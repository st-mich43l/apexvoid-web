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
    float a = turn - omega * phase * CYCLE + r * 0.022 + 0.37 * float(i);
    /* Slow eddies push the filaments in and out so they never read as rings. */
    float eddy = textureLod(uNoise, vec2(a * 2.0 + 0.19, r / SPAN * 0.45), 2.0).r;
    float v = r / SPAN + (eddy - 0.5) * 0.2;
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
  vec3 color = mix(uDisk[0], uDisk[1], smoothstep(0.0, 0.07, x));
  color = mix(color, uDisk[2], smoothstep(0.05, 0.3, x));
  return mix(color, uDisk[3], smoothstep(0.42, 1.0, x));
}

void main() {
  vec2 screen = (gl_FragCoord.xy - uCenter) / uScale;
  vec2 p = mat2(COS_ROLL, -SIN_ROLL, SIN_ROLL, COS_ROLL) * screen;
  float dist = max(length(p), 1e-4);
  float b = dist * CRITICAL_B;
  float px = 1.0 / uScale;

  vec3 color = vec3(0.0);
  float through = 1.0;

  if (b < MAX_B) {
    vec2 dir = p / dist;
    float row = pathRow(b);
    float phi = atan(COS_I, -SIN_I * dir.y);
    for (int image = 0; image < 3; image++) {
      float u = inverseRadius(row, phi);
      float r = 1.0 / max(u, 1e-3);
      float lod = log2(clamp(fwidth(r) / SPAN * 512.0, 1.0, 64.0));
      if (r > INNER - 0.4 && r < OUTER) {
        vec3 at = vec3(sin(phi) * dir, cos(phi));
        float theta = atan(at.y * COS_I - at.z * SIN_I, at.x);
        float noise = gas(theta / (2.0 * PI), r, lod);
        float edge = smoothstep(INNER - 0.4, INNER + 0.7, r)
          * (1.0 - smoothstep(OUTER * 0.66, OUTER, r));
        float density = 0.14 + 3.2 * pow(smoothstep(0.22, 0.82, noise), 2.0);

        /* The side turning toward the viewer is brighter. */
        float beta = sqrt(1.0 / (r - 2.0));
        float boost = pow(sqrt(1.0 - beta * beta) / (1.0 + beta * SIN_I * at.x), 1.9);

        float rim = exp(-pow((r - INNER - 0.5) / 0.45, 2.0));
        float glow = (pow(INNER / r, 1.15) * density * 0.74 + rim * 0.45) * edge * boost;
        float fade = image == 0 ? 1.0 : 0.8;

        if (uLight > 0.5) {
          float alpha = (1.0 - exp(-glow * 2.1)) * fade;
          color += through * tint(r) * alpha;
          through *= 1.0 - alpha;
        } else {
          color += through * tint(r) * glow * fade;
          through *= 1.0 - edge * clamp(0.2 + density * 0.4, 0.0, 0.92);
        }
      }
      phi += PI;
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
    behind = vec4(uDisk[0], 1.0) * ring + behind * (1.0 - ring);
    outColor = vec4(color + through * behind.rgb, 1.0 - through * (1.0 - behind.a));
    return;
  }

  vec3 ring = mix(uDisk[1], uDisk[0], line) * (line * 1.5 + soft * 0.22) * lit;
  vec3 light = color + through * (ring + uHalo.rgb * halo);
  /* Highlights roll off toward white instead of clipping to a flat color. */
  light = 1.0 - exp(-light * 1.15);
  float cover = 1.0 - through * (1.0 - shadow);
  vec3 base = uCore * shadow * through;
  outColor = vec4(
    light + base * (1.0 - light),
    max(cover, max(light.r, max(light.g, light.b)))
  );
}`;
