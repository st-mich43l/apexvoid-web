import { BEAMING, CHROMA_RANGE, PROFILE_RADIUS } from './disk';
import { DISK, TAIL } from './geometry';
import { CRITICAL_B, MAX_B, MAX_PHI, ROW_SPLIT } from './lensing';

/** One triangle that covers the whole target. */
export const VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const float = (value: number) => value.toFixed(8);

const ELEVATION = Math.PI / 2 - DISK.inclination;
/** Where the plunging gas starts to be dense enough to matter. */
const FLOOR = 3.4;
/** Keeps a position even for gas that gives off next to no light. */
const EPSILON = 0.002;
/** Screen radius of the ring's inner edge, in shadow radii. */
export const GAP_RADIUS = 1.17;
/** Top of the band where it crosses the shadow, in shadow radii. */
const BAND_TOP = -0.025;

const SCREEN = `
const float PI = ${float(Math.PI)};
const float SIN_ROLL = ${float(Math.sin(-DISK.roll))};
const float COS_ROLL = ${float(Math.cos(-DISK.roll))};
/** Turns the screen so that the disk lies flat. */
const mat2 UNROLL = mat2(COS_ROLL, -SIN_ROLL, SIN_ROLL, COS_ROLL);
const float EPSILON = ${float(EPSILON)};
`;

/**
 * The geometry pass. Marches each pixel's light path through the volume of the
 * disk, front to back, with emission and absorption. Nothing here depends on
 * time or theme, so it runs once per size and its result is cached.
 *
 * The light is kept in two layers, the inner gas of the ring and the thin outer
 * disk, so that a pixel on the edge of one never averages their positions. Each
 * layer is a texel: where its light came from (x, z, weighted by the light) so
 * that the moving gas can be shaded later, the amount of light, and the opacity
 * it adds. A third texel keeps each layer's height above the midplane and its
 * radius. All of these are plain sums, so subsamples add up and anti-alias
 * every edge. Paths are followed through two passes of the disk; past that
 * lies the photon ring, which is drawn analytically instead.
 *
 * One liberty: inside the ring, nothing is drawn above the band. The disk's
 * own sides would otherwise hook down into the dark gap.
 */
export const TRACE = `#version 300 es
precision highp float;

uniform vec2 uCenter;
uniform float uScale;
uniform vec2 uJitter;
uniform float uWeight;
/** Where in each step to sample, 0 to 1; differs between subsamples. */
uniform float uSlice;
uniform int uSteps;
uniform sampler2D uPaths;
uniform sampler2D uProfile;

layout(location = 0) out vec4 outInner;
layout(location = 1) out vec4 outOuter;
/** Heights of the two layers, then their radii. */
layout(location = 2) out vec4 outShape;

${SCREEN}
const float CRITICAL_B = ${float(CRITICAL_B)};
const float MAX_B = ${float(MAX_B)};
const float MAX_PHI = ${float(MAX_PHI)};
const float ROW_SPLIT = ${float(ROW_SPLIT)};
const float SIN_B = ${float(Math.sin(ELEVATION))};
const float COS_B = ${float(Math.cos(ELEVATION))};
const float FLARE = ${float(DISK.flare)};
const float OUTER = ${float(DISK.outer)};
const float FLOOR = ${float(FLOOR)};
const float PROFILE_RADIUS = ${float(PROFILE_RADIUS)};
/** Scale heights either side of the midplane that are worth marching. */
/** How much thicker the near side's rim is, which deepens the band. */
const float SWELL = 0.45;
const float REACH = 3.0 * FLARE * (1.0 + SWELL);
/** Extra opacity of the near rim. */
const float NEAR_SOLID = 9.0;
/** Most optical depth taken in one step. */
const float MAX_DEPTH = 0.3;
const float GAP_RADIUS = ${float(GAP_RADIUS)};
const float BAND_TOP = ${float(BAND_TOP)};

float pathRow(float b) {
  if (b < CRITICAL_B)
    return ROW_SPLIT * (1.0 - sqrt(max(0.0, 1.0 - b / CRITICAL_B)));
  float s = sqrt((b - CRITICAL_B) / (MAX_B - CRITICAL_B));
  return ROW_SPLIT + (1.0 - ROW_SPLIT) * s;
}

/** u = 1 / r after sweeping phi along the path in this row. */
float inverseRadius(float row, float b, float phi) {
  /* Paths aimed near the center barely bend, and the table is coarse there. */
  if (b < 1.5) return sin(min(phi, 0.5 * PI)) / b;
  vec2 size = vec2(textureSize(uPaths, 0));
  vec2 uv = (vec2(phi / MAX_PHI, row) * (size - 1.0) + 0.5) / size;
  return textureLod(uPaths, uv, 0.0).r;
}

void main() {
  vec2 q = UNROLL * ((gl_FragCoord.xy + uJitter - uCenter) / uScale);
  float dist = max(length(q), 1e-4);
  float b = dist * CRITICAL_B;
  vec4 inner = vec4(0.0);
  vec4 outer = vec4(0.0);
  vec4 shape = vec4(0.0);

  /* Nothing is drawn in the gap above the band. The edge of that cut is a
     couple of pixels soft, like the band's other edge. */
  float soft = 1.5 / uScale;
  float keep = 1.0
    - (1.0 - smoothstep(GAP_RADIUS - soft, GAP_RADIUS + soft, dist))
    * smoothstep(BAND_TOP - soft, BAND_TOP + soft, q.y);
  if (keep > 0.0 && b < min(MAX_B, OUTER + 2.0)) {
    vec2 dir = q / dist;
    float row = pathRow(b);
    /* The orbital plane of this path against the disk plane. */
    float tilt = max(length(vec2(SIN_B, COS_B * dir.y)), 1e-4);
    float node = atan(SIN_B, -COS_B * dir.y);
    float window = asin(min(1.0, REACH / tilt));
    float through = 1.0;
    /* Length of a step as a share of the radius. */
    float stride = 3.6 / float(uSteps);
    /* The angle at which light comes within the disk's rim. Newton steps from
       the straight line find it closely, so no step boundary shows. */
    float first = asin(min(b / OUTER, 1.0));
    for (int i = 0; i < 2 && b < OUTER; i++)
      first += (1.0 / OUTER - inverseRadius(row, b, first)) * b * cos(first);
    int steps = 0;

    for (int k = 0; k < 2 && through > 0.004; k++) {
      /* The second pass hugs the ring; leave that to the hairline. */
      if (k == 1 && dist < 1.06) break;
      float centre = node + float(k) * PI;
      float phi = max(centre - window, first);
      float end = min(centre + window, MAX_PHI);
      for (int i = 0; i < 400; i++) {
        if (i >= uSteps || phi >= end || through <= 0.004) break;
        float u = inverseRadius(row, b, phi);
        /* Captured by the hole. */
        if (u > 1.0 / FLOOR) break;
        /* Beyond the rim: skip ahead, and stop once on the way out. */
        if (u < 0.98 / OUTER) {
          if (phi > 1.7) break;
          phi += 0.012;
          continue;
        }
        float r = 1.0 / max(u, 1e-4);
        /* Length swept per radian, from the orbit's first integral. */
        float speed = sqrt(1.0 / (b * b) + 2.0 * u * u * u) * r * r;
        float dphi = clamp(stride * r / speed, 1e-5, 0.1);
        /* Well clear of the gas, jump to where it begins. The height falls by
           at most tilt per radian, so this never overshoots. */
        float clear = abs(tilt * sin(phi - node)) - REACH;
        dphi = min(max(dphi, min(clear / tilt, 0.15)), end - phi);
        float mid = phi + uSlice * dphi;
        float rm = 1.0 / max(inverseRadius(row, b, mid), 1e-4);
        /* Height above the disk plane as a share of the radius. */
        float lift = -tilt * sin(mid - node);
        float across = rm * sqrt(max(1e-6, 1.0 - lift * lift));
        vec2 at = rm * vec2(
          sin(mid) * dir.x,
          cos(mid) * COS_B - sin(mid) * SIN_B * dir.y);
        float swell = 1.0 + SWELL * max(0.0, at.y / across)
          * smoothstep(11.0, 17.0, across);
        /* The sides taper towards the rim, which thins the tails. */
        float taper = 1.0 - 0.5 * smoothstep(14.0, 22.0, across)
          * (1.0 - max(0.0, at.y / across));
        /* The outer disk, which makes the band, is flatter than the ring's. */
        float slim = mix(1.0, 0.82, smoothstep(10.0, 13.0, across));
        float height = rm * lift / (FLARE * swell * taper * slim * across);
        vec2 gas = textureLod(uProfile, vec2(across / PROFILE_RADIUS, 0.5), 0.0).rg;
        /* The near rim is seen edge-on, where it must hide all behind it and
           end in a clean edge: flat-topped rather than a soft bell. */
        float near = max(0.0, at.y / across) * smoothstep(11.0, 17.0, across);
        float fill = mix(
          exp(-0.5 * height * height),
          exp(-pow(height * height / 2.8, 3.0)),
          near);
        float depth = gas.r * (1.0 + NEAR_SOLID * near) * fill * speed * dphi;
        /* Through the second image the far outer disk only drew a stray,
           hard-cornered thread beside the crescent. */
        if (k == 1) depth *= 1.0 - smoothstep(12.4, 14.0, across);
        /* Dense gas is taken in smaller steps, so that the opacity builds up
           smoothly instead of in one jump. */
        if (depth > MAX_DEPTH) {
          dphi *= MAX_DEPTH / depth;
          depth = MAX_DEPTH;
        }
        if (depth > 0.0) {
          float added = through * (1.0 - exp(-depth));
          through -= added;
          float light = added * (gas.g + EPSILON);
          float far = smoothstep(11.4, 12.4, across);
          vec4 gathered = vec4(at * light, light, added);
          inner += gathered * (1.0 - far);
          outer += gathered * far;
          float level = clamp(height, -4.0, 4.0);
          shape += light * vec4(
            level * (1.0 - far), level * far,
            across * (1.0 - far), across * far);
        }
        phi += dphi;
        steps++;
      }
    }
  }

  outInner = inner * keep * uWeight;
  outOuter = outer * keep * uWeight;
  outShape = shape * keep * uWeight;
}`;

/**
 * Run once after the march. Seen edge-on, a pixel of the outer disk covers a
 * long stretch of it, so where its light came from is smoothed over the
 * neighbors to stop the strands breaking into speckle. Writes those sums, their
 * weight, and how much the radius jumps nearby.
 */
export const PREFILTER = `#version 300 es
precision highp float;

uniform sampler2D uOuter;
uniform sampler2D uShape;

layout(location = 0) out vec4 outPlace;
layout(location = 1) out vec4 outSpread;

${SCREEN}

void main() {
  vec2 texel = 1.0 / vec2(textureSize(uOuter, 0));
  vec2 uv = gl_FragCoord.xy * texel;
  vec4 outer = textureLod(uOuter, uv, 0.0);
  vec4 shape = textureLod(uShape, uv, 0.0);
  vec4 place = outer;
  vec4 form = shape;
  float centre = log(max(shape.w, 1e-6) / max(outer.z, 1e-6));
  float rough = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 step = vec2(i < 2 ? 1.6 : -1.6, (i & 1) == 0 ? 0.8 : -0.8) * texel;
    place += textureLod(uOuter, uv + step, 0.0);
    form += textureLod(uShape, uv + step, 0.0);
  }
  /* The jumps lie along the band, so the spread is looked for across it, far
     enough that the fade has no ragged edge. */
  vec2 normal = vec2(-SIN_ROLL, COS_ROLL) * texel;
  for (int i = 0; i < 4; i++) {
    vec2 step = normal * (i < 2 ? 1.5 : 3.5) * ((i & 1) == 0 ? 1.0 : -1.0);
    float near = textureLod(uOuter, uv + step, 0.0).z;
    float radius = textureLod(uShape, uv + step, 0.0).w;
    if (min(near, outer.z) > 1e-4)
      rough = max(rough, abs(log(radius / near) - centre) * (i < 2 ? 1.0 : 0.6));
  }
  outPlace = vec4(place.xy, form.y, form.w);
  outSpread = vec4(place.z, rough, 0.0, 0.0);
}`;

/**
 * The shading pass, every frame: colors the cached light with the moving gas.
 * Writes linear, unbounded light in rgb and the gas opacity in alpha.
 */
export const SHADE = `#version 300 es
precision highp float;

uniform sampler2D uInner;
uniform sampler2D uOuter;
uniform sampler2D uShape;
uniform sampler2D uPlace;
uniform sampler2D uSpread;
uniform sampler2D uChroma;
uniform sampler2D uNoise;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uScale;
uniform float uTime;

out vec4 outColor;

${SCREEN}
const float EDGE = ${float(DISK.edge)};
const float ISCO = ${float(DISK.isco)};
const float SPEED = ${float(DISK.angularSpeed)};
const float SIN_I = ${float(Math.sin(DISK.inclination))};
const float DOPPLER = ${float(BEAMING.doppler)};
const float BEAMING = ${float(BEAMING.exponent)};
const float REFERENCE = ${float(BEAMING.reference)};
const float EDGE_SHIFT = ${float(Math.sqrt(1 - 3 / DISK.edge))};
const float CHROMA_MIN = ${float(CHROMA_RANGE[0])};
const float CHROMA_MAX = ${float(CHROMA_RANGE[1])};
/* The palette's tints: crest and streak, shadowed strands, underside. */
uniform vec3 uWarm;
uniform vec3 uSlate;
uniform vec3 uDusk;
/** Seconds before a layer of gas is renewed, which stops it winding up. */
const float CYCLE = 16.0;

/**
 * The state of the flowing gas at one place, about -1 to 1: density, then
 * temperature. The pattern is stretched along the orbit, bent by a slower
 * field into eddies, and carried round at the Keplerian rate. Two copies are
 * cross-faded so that neither is ever seen to reset.
 */
vec2 flow(float r, float theta, float layer, float eddy, float detail) {
  float omega = SPEED * pow(ISCO / max(r, EDGE), 1.5);
  float across = log(r) + layer;
  vec2 sum = vec2(0.0);
  float power = 0.0;
  for (int i = 0; i < 2; i++) {
    float phase = fract(uTime / CYCLE + 0.5 * float(i));
    float weight = 1.0 - abs(2.0 * phase - 1.0);
    float turn = (theta - omega * (phase - 0.5) * CYCLE) / (2.0 * PI);
    vec2 uv = vec2(turn * 2.0, across * 1.6) + float(i) * vec2(0.37, 0.61);
    vec2 bend = textureLod(uNoise, vec2(turn * 3.0, across * 0.9) + 0.17, 0.0).ba - 0.5;
    uv += bend * vec2(0.1, 0.22) * eddy;
    /* Long, thin strands over broad drifts of denser gas. */
    vec2 broad = textureLod(uNoise, uv, 0.0).rg - 0.5;
    vec2 fine = textureLod(uNoise, vec2(uv.x, uv.y * 3.0 + 0.5), 0.0).rg - 0.5;
    sum += (broad + 0.7 * detail * fine) * weight;
    power += weight * weight;
  }
  return clamp(sum / sqrt(power) * 2.2, -1.0, 1.0);
}

/** The cached sums for one layer: its light, and its height and radius. */
struct Sample {
  /* The light and opacity of this pixel. */
  vec4 light;
  /* Position sums, height and radius, which may be smoothed: all are
     weighted by the light, so they average correctly. */
  vec4 where;
  float lift;
  float radius;
  /* How far the log of the radius varies among the neighbors. */
  float rough;
};

/*
 * Lensing stretches a few degrees of the disk's far side into the whole arch,
 * so along the arch the disk's own azimuth barely changes. The shoulders are
 * therefore placed by direction on screen: lean is 0 straight above the hole
 * and 1 level with it, and sweep marks where the arch flares into the band.
 */
void shade(
  Sample from, vec2 q, float lean, float sweep,
  inout vec3 light, inout float cover
) {
  vec4 texel = from.light;
  if (texel.z <= 1e-6) return;
  vec2 at = from.where.xy / from.where.z;
  float r = max(from.radius / from.where.z, 3.4);
  float theta = atan(at.x, at.y);
  float amount = max(texel.z - EPSILON * texel.a, 0.0);

  float outer = smoothstep(11.5, 13.5, r);
  float lift = from.lift / from.where.z;
  /* The shoulders, where the sides of the disk are bent up into the ring, are
     where its flow shows most. */
  float side = smoothstep(0.4, 0.95, abs(sin(theta)));
  /* Where the disk is squeezed into few pixels, its strands would alias into
     speckle, so they fade towards an even tone there. */
  float layer = 0.09 * outer * lift;
  /* The angle is taken as a direction, which has no jump where it wraps. */
  float turning = length(fwidth(vec2(sin(theta), cos(theta))));
  float calm = (1.0 - smoothstep(0.012, 0.045, fwidth(log(r) + layer)))
    * (1.0 - smoothstep(0.02, 0.1, turning))
    /* fwidth only compares within blocks of four pixels, so a jump between
       blocks would slip past it and leave dashes. */
    * (1.0 - smoothstep(0.015, 0.09, from.rough));
  /* The finest strands go first: on the near rim they fall to a pixel and
     would break into dashes. */
  float detail = 1.0
    - outer * smoothstep(0.0012, 0.006, fwidth(log(r) + layer));
  /* Varies the flow along the arch, which would otherwise be bare rings. */
  float along = theta + 1.3 * sweep * sign(q.x) * asin(min(lean, 1.0));
  vec2 gas = calm * flow(r, along, layer, 1.0 + 0.25 * side, detail);
  float gravity = sqrt(max(1.0 - 3.0 / r, 0.05));
  float beta = DOPPLER * inversesqrt(max(r - 2.0, 1.5));
  /* The left side turns toward the viewer. */
  float shift = gravity / (1.0 + beta * SIN_I * sin(theta));
  /* Cooler wisps matter most in the thin outer gas. */
  float wisp = mix(0.035, 0.16, max(smoothstep(10.0, 15.0, r), 0.7 * max(side, sweep)));
  float temperature = pow(max(r, EDGE) / EDGE, -0.75) * shift / EDGE_SHIFT;
  temperature *= 1.0 + wisp * gas.y;
  float coordinate = (temperature - CHROMA_MIN) / (CHROMA_MAX - CHROMA_MIN);
  vec3 hue = textureLod(uChroma, vec2(coordinate, 0.5), 0.0).rgb;

  float ripple = mix(0.16, 0.25, max(smoothstep(9.0, 15.0, r), max(side, sweep)));
  float density = 1.0 + ripple * gas.x;
  /* Gas seen thin and far out catches the light in strands. */
  float strand = 1.0 + 1.6 * smoothstep(13.0, 16.0, r) * max(gas.y, 0.0);
  /* Out where the disk is seen edge-on, its upper layers glow warm and its
     underside falls into shadow. */
  float height = lift + 0.45 * gas.y;
  float toward = smoothstep(-0.9, 0.2, cos(theta));
  /* The tails cool and fade towards the rim. */
  float ahead = max(0.0, cos(theta));
  float tail = 1.0 - 0.8 * smoothstep(16.0, 23.0, r) * (1.0 - ahead);
  float top = outer * toward * tail * smoothstep(0.0, 0.9, height);
  /* The very crest of the near rim catches the light as a thin warm edge. */
  float crest = outer * toward * tail * smoothstep(0.5, 0.9, height);
  float under = outer * smoothstep(0.05, -0.75, height);
  vec3 rim = mix(mix(hue, uWarm, top), uDusk, under);
  float shade = mix(1.0, 0.3, under);
  float edge = 1.0 + 1.5 * top + 3.0 * crest + 0.8 * sweep * outer;

  /* The shoulders: a warm streak, then cool shadowed strands out to the rim.
     The approaching side, on the left, runs warmer. */
  float warmth = q.x < 0.0 ? 1.0 : 0.55;
  float fold = flow(r, along, 2.0 * log(r), 0.7, detail).y
    * (1.0 - smoothstep(0.006, 0.022, fwidth(log(r))));
  float streak = exp(-pow((r - 8.4 - 1.2 * fold) / 0.8, 2.0));
  float cool = sweep * smoothstep(8.6, 10.2, r + 1.4 * fold);
  rim = mix(rim, uWarm, sweep * warmth * streak);
  rim = mix(rim, uSlate, cool * (q.x < 0.0 ? 0.65 : 0.85));
  shade *= 1.0 - cool * (0.56 + 0.25 * fold);
  shade *= 1.0 - 0.22 * sweep * warmth * streak;

  /* The far side's veil, lifted over the hole, fades with radius there. */
  float behind = smoothstep(-0.3, -0.85, cos(theta));
  float flare = mix(12.5, 13.3, smoothstep(0.25, 0.7, lean));
  float reach = mix(40.0, flare, behind);
  float shown = mix(1.0, 0.05, smoothstep(reach, reach + 2.2, r) * outer);

  /* Away from the hole the band is dimmer and its body slate blue, with peach
     left in the brighter strands and on the crest. The shoulders, higher up,
     keep their light. */
  float tails = outer * smoothstep(1.2, 2.4, abs(q.x))
    * (1.0 - smoothstep(0.4, 0.7, q.y));
  rim = mix(rim, uSlate, tails * (1.0 - under) * (1.0 - 0.7 * crest)
    * clamp(0.65 - 1.2 * gas.y, 0.0, 1.0));
  shade *= (1.0 - 0.45 * tails) * (1.0 + 0.7 * tails * gas.x);

  light += rim * amount * pow(shift / REFERENCE, BEAMING)
    * density * strand * shade * edge * shown;
  cover += texel.a * shown;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 light = vec3(0.0);
  float cover = 0.0;
  vec2 q = UNROLL * ((gl_FragCoord.xy - uCenter) / uScale);
  float lean = abs(q.x) / max(length(q), 1e-4);
  float sweep = smoothstep(-0.05, 0.12, q.y) * smoothstep(0.3, 0.85, lean)
    * (1.0 - smoothstep(2.1, 2.9, abs(q.x)));
  vec4 shape = textureLod(uShape, uv, 0.0);
  vec4 inner = textureLod(uInner, uv, 0.0);
  shade(Sample(inner, inner, shape.x, shape.z, 0.0),
    q, lean, sweep, light, cover);

  /* The outer layer's place comes already smoothed. */
  vec4 outer = textureLod(uOuter, uv, 0.0);
  vec4 place = textureLod(uPlace, uv, 0.0);
  vec2 spread = textureLod(uSpread, uv, 0.0).rg;
  shade(Sample(outer, vec4(place.xy, spread.x, 0.0), place.z, place.w, spread.y),
    q, lean, sweep, light, cover);
  /* The tails fade out along the band, short of the canvas edge. */
  float ends = 1.0 - smoothstep(${float(TAIL.from)}, ${float(TAIL.to)}, abs(q.x));
  outColor = vec4(light, min(cover, 1.0)) * ends;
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
  float knee = uThreshold * 0.4;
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

/** Colors in a gradient, passed as (position, linear rgb). */
export const GAP_STOPS = 6;
export const INK_STOPS = 5;

/**
 * The finishing pass, at full resolution: bloom and tone mapping, the shadow
 * and the gap around it, the photon ring, a faint halo, dither and the soft
 * canvas border. Writes premultiplied color for the 2D canvas.
 */
export const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uInner;
uniform sampler2D uOuter;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uScale;
uniform float uBloomStrength;
uniform float uExposure;
uniform float uLight;
uniform vec4 uGap[${GAP_STOPS}];
uniform vec3 uRing;
uniform vec3 uHalo;
uniform vec3 uInk[${INK_STOPS}];
uniform vec3 uShadowInk[2];
out vec4 outColor;

${SCREEN}
const float GAP_RADIUS = ${float(GAP_RADIUS)};

/** Narkowicz's fit of the ACES film curve. */
float film(float x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 encode(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 gapColor(float d) {
  vec3 color = uGap[0].yzw;
  for (int i = 1; i < ${GAP_STOPS}; i++)
    color = mix(color, uGap[i].yzw,
      clamp((d - uGap[i - 1].x) / max(uGap[i].x - uGap[i - 1].x, 1e-4), 0.0, 1.0));
  return color;
}

vec3 inkColor(float t) {
  float at = clamp(t, 0.0, 1.0) * ${float(INK_STOPS - 1)};
  vec3 color = uInk[0];
  for (int i = 1; i < ${INK_STOPS}; i++)
    color = mix(color, uInk[i], clamp(at - float(i - 1), 0.0, 1.0));
  return color;
}

void main() {
  vec2 screen = (gl_FragCoord.xy - uCenter) / uScale;
  float dist = length(screen);
  float px = 1.0 / uScale;
  vec2 uv = gl_FragCoord.xy / uSize;
  vec4 gas = texelFetch(uScene, ivec2(gl_FragCoord.xy), 0);

  /* Tone mapping on luminance keeps the hue; highlights then ease to cream. */
  vec3 hdr = gas.rgb;
  if (uBloomStrength > 0.0)
    hdr += textureLod(uBloom, uv, 0.0).rgb * uBloomStrength;
  hdr *= uExposure;
  float y = dot(hdr, vec3(0.2126, 0.7152, 0.0722));
  float mapped = film(y);
  vec3 tone = hdr * (mapped / max(y, 1e-5));
  vec3 cream = vec3(1.0, 0.91, 0.89) * (mapped / 0.93);
  tone = mix(tone, cream, 0.6 * smoothstep(0.7, 0.98, mapped));
  tone = min(tone, vec3(1.0));

  float cover = gas.a;
  float disc = 1.0 - smoothstep(GAP_RADIUS - px, GAP_RADIUS + px, dist);
  /* The near side of the disk passes in front of the photon ring. */
  float hidden = smoothstep(0.2, 0.7,
    textureLod(uInner, uv, 0.0).a + textureLod(uOuter, uv, 0.0).a);
  float apart = (dist - 1.0) / px;
  float line = exp(-apart * apart / 0.7) * (1.0 - hidden);

  vec4 result;
  if (uLight > 0.5) {
    /* Violet ink: the same shapes, with brightness thinning the ink. */
    float shine = pow(mapped, 0.72);
    /* Thin veils would only print as grey haze, so they take no ink. */
    float body = max(smoothstep(0.45, 0.95, cover), smoothstep(0.025, 0.11, mapped));
    /* The threshold above would end the tails bluntly, so the ink itself
       thins along the band. */
    body *= 1.0
      - smoothstep(${float(TAIL.from - 0.6)}, ${float(TAIL.to - 0.1)},
        abs((UNROLL * screen).x));
    vec3 ink = inkColor(shine);
    vec3 under = mix(uShadowInk[0], uShadowInk[1], smoothstep(0.72, 1.14, dist));
    float alpha = body + (1.0 - body) * disc;
    vec3 color = ink * body + under * (1.0 - body) * disc;
    color = mix(color, uRing, line * 0.9);
    alpha = mix(alpha, 1.0, line * 0.9);
    result = vec4(color, alpha);
  } else {
    /* A faint warm bloom around the ring. */
    float halo = 0.085 * smoothstep(2.35, 1.72, dist) * smoothstep(1.5, 1.72, dist);
    vec3 under = gapColor(dist) * disc;
    vec3 color = encode(tone) + under * (1.0 - cover);
    float alpha = cover + (1.0 - cover) * disc;
    color += uHalo * halo * (1.0 - alpha);
    alpha += halo * (1.0 - alpha);
    color = mix(color, uRing, line * 0.95);
    alpha = mix(alpha, 1.0, line * 0.95);
    result = vec4(color, max(alpha, max(color.r, max(color.g, color.b))));
  }

  /* Triangular dither of one level, only where something is drawn. */
  float noise = hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 17.3) - 1.0;
  float drawn = step(1.5 / 255.0, result.a) * step(1.5 / 255.0, max(result.r, result.b));
  result.rgb = clamp(result.rgb + noise / 255.0 * drawn, 0.0, 1.0);
  result.rgb = min(result.rgb, vec3(result.a));
  /* Nothing reaches the border, so the canvas never shows as a box. */
  vec2 edge = min(gl_FragCoord.xy, uSize - gl_FragCoord.xy) / uSize;
  outColor = result * smoothstep(0.0, 0.09, edge.x) * smoothstep(0.0, 0.09, edge.y);
}`;
