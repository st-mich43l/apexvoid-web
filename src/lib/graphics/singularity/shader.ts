import { DISK } from './geometry';
import { CRITICAL_B, MAX_B, MAX_PHI, ROW_SPLIT } from './lensing';

/** One triangle that covers the whole canvas. */
export const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const float = (value: number) => value.toFixed(8);

/**
 * Follows each pixel's light path back to the disk. A path can cross the disk
 * plane three times: the direct image, the lensed one below the hole and a
 * faint third near the photon ring. Output is premultiplied.
 */
export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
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

/** Two layers of orbiting gas, cross-faded so neither is ever seen to reset. */
float gas(float turn, float r, float lod) {
  float omega = SPEED * pow(INNER / r, 1.5) / (2.0 * PI);
  float sum = 0.0;
  float power = 0.0;
  for (int i = 0; i < 2; i++) {
    float phase = fract(uTime / CYCLE + 0.5 * float(i));
    float weight = 1.0 - abs(2.0 * phase - 1.0);
    float a = turn - omega * phase * CYCLE + r * 0.008 + 0.37 * float(i);
    /* Slow eddies push the filaments in and out so they never read as rings. */
    float eddy = textureLod(uNoise, vec2(a * 2.0 + 0.19, r / SPAN * 0.45), 2.0).r;
    float v = r / SPAN + (eddy - 0.5) * 0.035;
    float coarse = textureLod(uNoise, vec2(a, v), lod).r;
    float fine = textureLod(uNoise, vec2(a * 3.0, v * 2.3 + 0.41), lod + 1.2).r;
    float clump = textureLod(uNoise, vec2(a * 2.0 + 0.63, v * 0.7), lod).r;
    sum += (coarse * 0.55 + fine * 0.25 + clump * 0.2 - 0.5) * weight;
    power += weight * weight;
  }
  return clamp(0.5 + sum / sqrt(power), 0.0, 1.0);
}

vec3 tint(float r) {
  float x = clamp((r - INNER) / (OUTER - INNER), 0.0, 1.0);
  vec3 color = mix(uDisk[0], uDisk[1], smoothstep(0.0, 0.08, x));
  color = mix(color, uDisk[2], smoothstep(0.06, 0.36, x));
  return mix(color, uDisk[3], smoothstep(0.4, 1.0, x));
}

/** Light collected from front to back. */
vec3 color = vec3(0.0);
float through = 1.0;

/**
 * Adds the disk where one light path meets it. The lensed far side is cut off
 * sooner than the rest, which keeps the halo round and the tails long.
 */
void disk(vec2 dir, float b, float weight, bool onlyFar) {
  float phi = atan(COS_I, -SIN_I * dir.y);
  float u = inverseRadius(pathRow(b), phi);
  float r = 1.0 / max(u, 1e-3);
  float lod = log2(clamp(fwidth(r) / SPAN * 512.0, 1.0, 64.0));
  vec3 at = vec3(sin(phi) * dir, cos(phi));
  float far = smoothstep(0.2, -0.5, at.z);
  float limit = mix(OUTER, HALO, far);
  if (onlyFar) weight *= far;
  if (r <= INNER - 0.4 || r >= limit || weight <= 0.0) return;

  float theta = atan(at.y * COS_I - at.z * SIN_I, at.x);
  float turn = theta / (2.0 * PI);
  float noise = gas(turn, r, lod);
  float edge = smoothstep(INNER - 0.4, INNER + 0.7, r)
    * (1.0 - smoothstep(limit * 0.55, limit, r));
  float speck = textureLod(uNoise, vec2(turn * 14.0 - uTime * 0.03, r / SPAN * 3.1), lod + 1.0).r;
  float glitter = pow(smoothstep(0.62, 0.86, speck), 2.0) * (1.0 - far);
  float density = 0.3 + 2.4 * pow(smoothstep(0.24, 0.8, noise), 2.0) + 3.0 * glitter;

  /* The side turning toward the viewer is brighter. */
  float beta = sqrt(1.0 / (r - 2.0));
  float boost = pow(sqrt(1.0 - beta * beta) / (1.0 + beta * SIN_I * at.x), 1.1);

  float rim = exp(-pow((r - INNER - 0.7) / 0.8, 2.0));
  float glow = (pow(INNER / r, 0.95 - 0.3 * far) * density * 0.74 + rim * 0.4) * edge * boost * weight;

  if (uLight > 0.5) {
    float alpha = 1.0 - exp(-glow * 1.7);
    color += through * tint(r) * alpha;
    through *= 1.0 - alpha;
  } else {
    color += through * tint(r) * glow;
    through *= 1.0 - weight * edge * clamp(0.45 + density * 0.3, 0.0, 0.95);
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
  float cloud = textureLod(uNoise, vec2(p.x * 0.29 + drift * 1.7, across * 0.4 + 0.3), 1.0).r;
  float speck = textureLod(uNoise, vec2(p.x * 1.35 + drift * 3.0, across * 1.9 + 0.7), 0.0).r;
  float grain = 0.12 + 1.7 * pow(smoothstep(0.3, 0.78, streak), 2.0)
    + 0.8 * smoothstep(0.45, 0.8, cloud)
    + 4.0 * pow(smoothstep(0.64, 0.88, speck), 2.0);

  float motes = grains(vec2(p.x + drift * 1.5, across) * 22.0, 0.22)
    + 0.7 * grains(vec2(p.x + drift * 2.5, across) * 47.0 + 9.0, 0.2);
  motes *= spread * reach * 2.2;

  float flare = exp(-pow((along - 1.35) / 0.85, 2.0));
  float side = mix(1.1, 0.9, smoothstep(-1.0, 1.0, p.x));
  float glow = band * reach * grain * (0.34 + 0.5 * flare) * side * smoothstep(0.0, 1.2, along + 0.45) + motes;
  vec3 hue = mix(uDisk[0], uDisk[1], smoothstep(0.7, 1.9, along));
  hue = mix(hue, uDisk[2], smoothstep(1.9, 3.8, along));

  if (uLight > 0.5) {
    float alpha = 1.0 - exp(-glow * 0.9);
    color += through * hue * alpha;
    through *= 1.0 - alpha;
  } else {
    color += hue * glow * 0.62;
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
    disk(dir, b, 1.0, false);
    /* The arch mirrored under the hole closes the halo into a ring. */
    if (dir.y < 0.0) {
      float under = smoothstep(0.0, 0.55, -dir.y);
      disk(vec2(dir.x, -dir.y), min(b * (1.0 + 0.22 * under), MAX_B), 0.6 * under, true);
    }
  }

  /* Behind the disk: the shadow, the photon ring and a faint halo. */
  float angle = atan(screen.y, screen.x);
  float lit = 0.3 + 0.7 * pow((1.0 + cos(angle - 0.75 * PI)) / 2.0, 0.8);
  float line = exp(-pow((dist - 1.014) / max(0.011, 1.1 * px), 2.0));
  float soft = exp(-pow((dist - 1.03) / 0.075, 2.0));
  float shadow = 1.0 - smoothstep(1.0 - px, 1.0 + px, dist);
  float halo = uHalo.a * exp(-max(dist - 1.0, 0.0) * 5.0) * (1.0 - shadow);

  if (uLight > 0.5) {
    vec4 behind = vec4(uCore, 1.0) * shadow + vec4(uHalo.rgb, 1.0) * halo;
    float ring = clamp((line + soft * 0.3) * lit, 0.0, 1.0);
    ring *= through * through;
    behind = vec4(uDisk[0], 1.0) * ring + behind * (1.0 - ring);
    outColor = vec4(color + through * behind.rgb, 1.0 - through * (1.0 - behind.a));
    return;
  }

  vec3 ring = mix(uDisk[1], uDisk[0], line) * (line * 1.5 + soft * 0.22) * lit;
  vec3 light = color + pow(through, 3.0) * (ring + uHalo.rgb * halo);
  /* Highlights roll off toward white instead of clipping to a flat color. */
  light = 1.0 - exp(-light * 1.05);
  /* Even the hottest gas stays lavender rather than turning plain white. */
  light *= mix(vec3(1.0), uDisk[1], 0.42);
  float cover = 1.0 - through * (1.0 - shadow);
  vec3 base = uCore * shadow * through;
  outColor = vec4(
    light + base * (1.0 - light),
    max(cover, max(light.r, max(light.g, light.b)))
  );
}

void main() {
  trace();
  /* Nothing reaches the border, so the canvas never shows as a box. */
  vec2 edge = min(gl_FragCoord.xy, uSize - gl_FragCoord.xy) / uSize;
  outColor *= smoothstep(0.0, 0.09, edge.x) * smoothstep(0.0, 0.09, edge.y);
}`;
