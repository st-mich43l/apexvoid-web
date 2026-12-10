import { DISK } from './geometry';
import { CRITICAL_B, HORIZON_U, MAX_B, MAX_PHI, ROW_SPLIT } from './lensing';

/** One triangle that covers the whole canvas. */
export const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const float = (value: number) => value.toFixed(8);

/**
 * Follows each pixel's light path back to the disk. A path can cross the disk
 * plane several times: the direct image, then thinner lensed images that hug
 * the shadow and stack into the photon ring.
 *
 * Dark theme: linear, unbounded light in rgb and the opacity of the shadow and
 * gas in alpha, for the bloom and tone mapping passes. Light theme: finished,
 * premultiplied ink.
 */
export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uCenter;
uniform float uScale;
uniform float uTime;
uniform float uLight;
uniform vec3 uDisk[4];
uniform vec3 uCore;
uniform vec4 uHalo;
uniform sampler2D uPaths;
uniform sampler2D uNoise;

out vec4 outColor;

const float PI = ${float(Math.PI)};
const float CRITICAL_B = ${float(CRITICAL_B)};
const float MAX_B = ${float(MAX_B)};
const float MAX_PHI = ${float(MAX_PHI)};
const float HORIZON_U = ${float(HORIZON_U)};
const float ROW_SPLIT = ${float(ROW_SPLIT)};
const float INNER = ${float(DISK.inner)};
const float OUTER = ${float(DISK.outer)};
const float HALO = ${float(DISK.halo)};
const float SPEED = ${float(DISK.angularSpeed)};
const float SIN_I = ${float(Math.sin(DISK.inclination))};
const float COS_I = ${float(Math.cos(DISK.inclination))};
const float SIN_ROLL = ${float(Math.sin(-DISK.roll))};
const float COS_ROLL = ${float(Math.cos(-DISK.roll))};
/** Radial distance covered by one repeat of the noise. */
const float SPAN = 17.0;
/** Seconds before a layer of gas is renewed, which stops it winding up. */
const float CYCLE = 36.0;
/** Where gas spirals in from the last stable orbit and fades. */
const float PLUNGE = 3.4;

float pathRow(float b) {
  if (b < CRITICAL_B)
    return ROW_SPLIT * (1.0 - sqrt(max(0.0, 1.0 - b / CRITICAL_B)));
  float s = sqrt((b - CRITICAL_B) / (MAX_B - CRITICAL_B));
  return ROW_SPLIT + (1.0 - ROW_SPLIT) * s;
}

float inverseRadius(float row, float phi) {
  vec2 size = vec2(textureSize(uPaths, 0));
  vec2 uv = (vec2(phi / MAX_PHI, row) * (size - 1.0) + 0.5) / size;
  return textureLod(uPaths, uv, 0.0).r;
}

/**
 * Orbiting gas, 0 to about 1. Two layers are cross-faded so neither is ever
 * seen to reset, and each mixes strands at three scales with slower clumps.
 */
float gas(float turn, float r, float lod) {
  float omega = SPEED * pow(INNER / max(r, INNER), 1.5) / (2.0 * PI);
  float sum = 0.0;
  float power = 0.0;
  for (int i = 0; i < 2; i++) {
    float phase = fract(uTime / CYCLE + 0.5 * float(i));
    float weight = 1.0 - abs(2.0 * phase - 1.0);
    float a = turn - omega * phase * CYCLE + r * 0.006 + 0.37 * float(i);
    float v = r / SPAN + 0.29 * float(i);
    /* Slow eddies push the strands in and out so they never read as rings. */
    float eddy = textureLod(uNoise, vec2(a * 2.0 + 0.19, v * 0.45), lod + 2.0).g;
    v += (eddy - 0.5) * 0.05;
    float wide = textureLod(uNoise, vec2(a, v), lod).r;
    float mid = textureLod(uNoise, vec2(a * 2.0 + 0.41, v * 2.0 + 0.13), lod + 0.6).r;
    float fine = textureLod(uNoise, vec2(a * 5.0 + 0.77, v * 3.7 + 0.59), lod + 1.4).r;
    float lump = textureLod(uNoise, vec2(a * 1.5 + 0.53, v * 0.9 + 0.21), lod).g;
    float strands = wide * 0.5 + mid * 0.32 + fine * 0.18;
    sum += (strands - 0.5 + (lump - 0.5) * 0.7) * weight;
    power += weight * weight;
  }
  return clamp(0.5 + 1.15 * sum / sqrt(power), 0.0, 1.0);
}

/**
 * Brand color for a temperature: 0 is the cool outer gas, 1 the hottest. The
 * ramp runs through the palette from deep violet to near white.
 */
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.5);
  vec3 color = mix(uDisk[3], uDisk[2], smoothstep(0.12, 0.5, t));
  color = mix(color, uDisk[1], smoothstep(0.55, 1.0, t));
  return mix(color, uDisk[0], smoothstep(0.95, 1.4, t));
}

/**
 * Temperature, 1 at the last stable orbit and falling outward like a thin
 * disk's. Gas falling inside that orbit stays hot but thins out.
 */
float temperature(float r) {
  return pow(max(r, INNER) / INNER, -0.8);
}

/** Light collected from front to back. */
vec3 color = vec3(0.0);
float through = 1.0;

/**
 * Adds the disk where one light path meets it, on its crossing number order.
 * The lensed far side of the direct image is cut off sooner than the rest,
 * which keeps the halo round and the tails long.
 */
void disk(vec2 dir, float b, int order, float weight, bool onlyFar) {
  float phi = atan(COS_I, -SIN_I * dir.y) + float(order) * PI;
  if (phi > MAX_PHI) return;
  float u = inverseRadius(pathRow(b), phi);
  /* Zero: the light escaped before this crossing. Horizon: it was captured. */
  if (u < 1e-4 || u > HORIZON_U - 0.02) return;
  float r = 1.0 / u;
  vec3 at = vec3(sin(phi) * dir, cos(phi));
  float far = order == 0 ? smoothstep(0.2, -0.5, at.z) : 0.0;
  float limit = mix(OUTER, HALO, far);
  if (onlyFar) weight *= far;
  if (r <= PLUNGE || r >= limit || weight <= 0.0) return;

  float lod = log2(clamp(fwidth(r) / SPAN * 512.0, 1.0, 64.0));
  float theta = atan(at.y * COS_I - at.z * SIN_I, at.x);
  float turn = theta / (2.0 * PI);
  float noise = gas(turn, r, lod);

  /* Inside the last stable orbit the gas thins out as it falls in. */
  float plunge = smoothstep(PLUNGE, INNER + 0.4, r);
  float edge = mix(0.06, 1.0, plunge) * smoothstep(PLUNGE, PLUNGE + 0.8, r)
    * (1.0 - smoothstep(limit * 0.5, limit, r));
  float speck = textureLod(uNoise, vec2(turn * 14.0 - uTime * 0.03, r / SPAN * 3.1), lod + 1.0).r;
  float glitter = pow(smoothstep(0.66, 0.9, speck), 2.0) * (1.0 - far);
  float density = 0.32 + 2.2 * pow(smoothstep(0.18, 0.86, noise), 1.7) + 2.2 * glitter;

  /* Gravitational and Doppler shift: the side turning toward the viewer is
     hotter and brighter, the receding side dimmer and deeper violet. */
  float rr = max(r, 3.2);
  float beta = inversesqrt(rr - 2.0);
  float shift = sqrt(1.0 - 3.0 / rr) / (1.0 + beta * SIN_I * at.x);
  float g = shift / 0.7071;
  float boost = pow(g, 1.45);

  float t = temperature(r) * pow(g, 0.7);
  float rim = exp(-pow((r - INNER - 0.5) / 0.9, 2.0));
  float glow = (pow(INNER / r, 1.15 - 0.35 * far) * density * 0.45 + rim * 0.35)
    * edge * boost * weight;
  /* Lensed images are squeezed thin, so their light is concentrated. */
  if (order > 0) glow *= 1.6;
  vec3 hue = ramp(t + 0.12 * glitter);

  if (uLight > 0.5) {
    float alpha = 1.0 - exp(-glow * 1.5);
    color += through * ramp(t * 0.85) * alpha;
    through *= 1.0 - alpha;
  } else {
    color += through * hue * glow;
    float block = weight * edge * clamp(0.4 + density * 0.3, 0.0, 0.95);
    through *= 1.0 - block * (order == 0 ? 1.0 : 0.5);
  }
}

float hash(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

/** Round grains placed at random, so no pattern ever repeats. */
float grains(vec2 at, float share) {
  vec2 cell = floor(at);
  float seed = hash(cell);
  if (seed > share) return 0.0;
  vec2 centre = 0.25 + 0.5 * vec2(hash(cell + 17.0), hash(cell + 43.0));
  float size = 0.08 + 0.16 * hash(cell + 71.0);
  return (1.0 - smoothstep(0.0, size, length(fract(at) - centre)))
    * (0.35 + 0.65 * hash(cell + 5.0));
}

/**
 * Dust standing off the disk plane: a bright blade that crosses the hole and
 * thins into two tails. p is measured along and across the disk.
 */
void dust(vec2 p) {
  float along = abs(p.x);
  float reach = 1.0 - smoothstep(2.2, OUTER / CRITICAL_B, along);
  if (reach <= 0.0) return;
  /* Follows the near side of the disk, easing out with no corner. */
  float drop = COS_I * 1.35 * exp(-p.x * p.x / 1.4);
  float across = p.y + drop;
  float width = 0.05 + 0.045 * along;
  float band = exp(-pow(across / width, 2.0));
  /* A thinner strand splits from the approaching tail. */
  float split = max(0.0, -p.x - 1.4) * 0.17;
  band += 0.8 * exp(-pow((across + split) / (width * 0.32), 2.0)) * step(p.x, -1.4);
  /* Loose motes scattered well beyond the blade. */
  float spread = exp(-pow(across / (width * 3.5), 2.0)) * smoothstep(1.1, 2.2, along);
  if (band + spread < 0.004) return;

  float drift = uTime * 0.012;
  float streak = textureLod(uNoise, vec2(p.x * 0.11 + drift, across * 0.85), 0.5).r;
  float cloud = textureLod(uNoise, vec2(p.x * 0.29 + drift * 1.7, across * 0.4 + 0.3), 1.0).g;
  float speck = textureLod(uNoise, vec2(p.x * 1.35 + drift * 3.0, across * 1.9 + 0.7), 0.0).r;
  float grain = 0.12 + 1.7 * pow(smoothstep(0.3, 0.78, streak), 2.0)
    + 0.8 * smoothstep(0.45, 0.8, cloud)
    + 4.0 * pow(smoothstep(0.66, 0.9, speck), 2.0);

  float motes = grains(vec2(p.x + drift * 1.5, across) * 22.0, 0.22)
    + 0.7 * grains(vec2(p.x + drift * 2.5, across) * 47.0 + 9.0, 0.2);
  motes *= spread * reach * 2.2;

  float flare = exp(-pow((along - 1.35) / 0.85, 2.0));
  /* The approaching (left) tail is brighter, like the disk. */
  float side = mix(1.3, 0.7, smoothstep(-1.5, 1.5, p.x));
  float glow = band * reach * grain * (0.3 + 0.5 * flare) * side * smoothstep(0.0, 1.2, along + 0.45) + motes;
  float heat = (1.0 - smoothstep(0.6, 3.8, along)) * mix(1.1, 0.75, smoothstep(-1.5, 1.5, p.x));
  vec3 hue = ramp(0.25 + 0.75 * heat);

  if (uLight > 0.5) {
    float alpha = 1.0 - exp(-glow * 0.9);
    color += through * ramp(0.2 + 0.6 * heat) * alpha;
    through *= 1.0 - alpha;
  } else {
    color += hue * glow * 0.6;
  }
}

void trace() {
  vec2 screen = (gl_FragCoord.xy - uCenter) / uScale;
  vec2 p = mat2(COS_ROLL, -SIN_ROLL, SIN_ROLL, COS_ROLL) * screen;
  float dist = max(length(p), 1e-4);
  float b = dist * CRITICAL_B;
  float px = 1.0 / uScale;

  dust(p);
  if (b < MAX_B) {
    vec2 dir = p / dist;
    disk(dir, b, 0, 1.0, false);
    /* The arch mirrored under the hole closes the halo into a ring. This one
       is artistic; the true lensed images follow. */
    if (dir.y < 0.0) {
      float under = smoothstep(0.0, 0.55, -dir.y);
      disk(vec2(dir.x, -dir.y), min(b * (1.0 + 0.22 * under), MAX_B), 0, 0.3 * under, true);
    }
    /* Higher orders only exist in a thin shell just outside the shadow. */
    float shell = b / CRITICAL_B;
    if (shell < 1.3) {
      disk(dir, b, 1, 1.0 - smoothstep(1.1, 1.3, shell), false);
      if (shell < 1.06) disk(dir, b, 2, 1.0, false);
    }
  }

  /* Behind the disk: the shadow, the photon ring and a faint halo. The ring is
     brightest on the approaching side, like the gas that feeds it. */
  float side = dot(p / dist, vec2(-0.9701425, 0.2425356));
  float lit = 0.32 + 0.68 * pow(clamp(0.5 + 0.5 * side, 0.0, 1.0), 1.4);
  float line = exp(-pow((dist - 1.008) / max(0.006, 0.9 * px), 2.0));
  float soft = exp(-pow((dist - 1.025) / 0.05, 2.0));
  float shadow = 1.0 - smoothstep(1.0 - px, 1.0 + px, dist);
  float halo = uHalo.a * exp(-max(dist - 1.0, 0.0) * 4.0) * (1.0 - shadow);

  if (uLight > 0.5) {
    vec4 behind = vec4(uCore, 1.0) * shadow + vec4(uHalo.rgb, 1.0) * halo;
    float ring = clamp((line + soft * 0.3) * lit, 0.0, 1.0);
    ring *= through * through;
    behind = vec4(uDisk[0], 1.0) * ring + behind * (1.0 - ring);
    outColor = vec4(color + through * behind.rgb, 1.0 - through * (1.0 - behind.a));
    return;
  }

  vec3 ring = mix(uDisk[1], uDisk[0], line) * (line * 2.4 + soft * 0.35) * lit;
  vec3 light = color + pow(through, 2.0) * (ring + uHalo.rgb * halo);
  /* The shadow is opaque; the gas only dims the stars behind it a little. */
  float cover = shadow + (1.0 - shadow) * (1.0 - through) * 0.3;
  outColor = vec4(light, cover);
}

void main() {
  trace();
}`;

/**
 * Dual-filter (Kawase) blur, the down step: one half-size pass of five taps.
 * The first pass also keeps only light above a soft threshold.
 */
export const DOWNSAMPLE = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uThreshold;
out vec4 outColor;

vec3 pick(vec2 uv) {
  vec3 c = textureLod(uSource, uv, 0.0).rgb;
  if (uThreshold <= 0.0) return c;
  float level = max(c.r, max(c.g, c.b));
  float knee = uThreshold * 0.6;
  float soft = clamp(level - uThreshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  return c * max(soft, level - uThreshold) / max(level, 1e-4);
}

void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 0.5;
  vec2 h = uTexel;
  vec3 sum = pick(uv) * 4.0;
  sum += pick(uv - h);
  sum += pick(uv + h);
  sum += pick(uv + vec2(h.x, -h.y));
  sum += pick(uv - vec2(h.x, -h.y));
  outColor = vec4(sum / 8.0, 1.0);
}`;

/** The up step: eight taps on a ring, added onto the next larger level. */
export const UPSAMPLE = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform vec2 uTarget;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec2 h = uTexel * 0.5;
  vec3 sum = textureLod(uSource, uv + vec2(-h.x * 2.0, 0.0), 0.0).rgb;
  sum += textureLod(uSource, uv + vec2(-h.x, h.y), 0.0).rgb * 2.0;
  sum += textureLod(uSource, uv + vec2(0.0, h.y * 2.0), 0.0).rgb;
  sum += textureLod(uSource, uv + vec2(h.x, h.y), 0.0).rgb * 2.0;
  sum += textureLod(uSource, uv + vec2(h.x * 2.0, 0.0), 0.0).rgb;
  sum += textureLod(uSource, uv + vec2(h.x, -h.y), 0.0).rgb * 2.0;
  sum += textureLod(uSource, uv + vec2(0.0, -h.y * 2.0), 0.0).rgb;
  sum += textureLod(uSource, uv + vec2(-h.x, -h.y), 0.0).rgb * 2.0;
  outColor = vec4(sum / 12.0, 1.0);
}`;

/**
 * Bloom, tone mapping and the soft canvas border, written premultiplied for
 * the 2D canvas. A little noise breaks up banding in the dark gradients.
 */
export const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uSize;
uniform float uBloomStrength;
uniform float uExposure;
uniform float uLight;
uniform vec3 uTint;
uniform vec3 uCore;
out vec4 outColor;

/** Narkowicz's fit of the ACES film curve. */
vec3 film(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec4 scene = texelFetch(uScene, ivec2(gl_FragCoord.xy), 0);
  vec4 result;
  if (uLight > 0.5) {
    result = scene;
  } else {
    vec3 bloom = textureLod(uBloom, gl_FragCoord.xy / uSize, 0.0).rgb;
    vec3 hdr = (scene.rgb + bloom * uBloomStrength) * uExposure;
    vec3 light = film(hdr);
    /* Even the hottest gas stays lavender rather than turning plain white. */
    light *= mix(vec3(1.0), uTint, 0.3);
    float cover = scene.a;
    vec3 base = uCore * cover;
    result = vec4(
      light + base * (1.0 - light),
      max(cover, max(light.r, max(light.g, light.b)))
    );
  }
  /* Triangular dither of about one level, only where something is drawn. */
  float n = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 17.3) - 1.0;
  result.rgb = clamp(result.rgb + n / 255.0 * step(1.5 / 255.0, result.a), 0.0, 1.0);
  result.rgb = min(result.rgb, vec3(result.a));
  /* Nothing reaches the border, so the canvas never shows as a box. */
  vec2 edge = min(gl_FragCoord.xy, uSize - gl_FragCoord.xy) / uSize;
  outColor = result * smoothstep(0.0, 0.09, edge.x) * smoothstep(0.0, 0.09, edge.y);
}`;
