// GLSL for the three layers. The two Heatmap sources are Paper Shaders' code as the site ships it;
// the ambient field is the site's own shader with a ShopOS-mark distance field added (marked "ShopOS").
window.SHADERS = {};

SHADERS.fullVert = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// ---------------------------------------------------------------- ambient field (WebGL 1)
SHADERS.ambientFrag = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScale;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uInk;
uniform vec3 uP;
uniform float uEnergy;
uniform float uSwirl;
uniform float uGlow;
uniform float uAlert;
uniform float uDim;
uniform vec2 uMouse;
uniform float uOrb;
uniform float uSilk;
// ShopOS: the mark's signed distance field, and how much of the white-glass look to use
uniform sampler2D uSdf;
uniform float uBrand;
// ShopOS: 0 = the round bead (the original orb), 1 = the mark's own outline
uniform float uShape;
// ShopOS: clear glass with iris on the rim only, the ShopOS orb
uniform float uClear;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm3(vec3 p) {
  float f = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    f += a * snoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return f;
}

vec3 sat(vec3 c, float k) { return max(mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, k), 0.0); }

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// ShopOS: signed distance to the mark, in units of the presence radius (negative inside).
// R holds a fine reading (+-0.5), G a coarse one (+-2); the texture spans +-1.6 radii.
float markSd(vec2 lp) {
  vec2 uv = vec2(0.5 + lp.x / 3.2, 0.5 - lp.y / 3.2);
  vec4 s = texture2D(uSdf, uv);
  float coarse = (s.g - 0.5) * 4.0;
  float d = abs(coarse) < 0.45 ? (s.r - 0.5) : coarse;
  return d + length(max(abs(lp) - 1.6, 0.0));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float mn = min(uRes.x, uRes.y);
  vec2 p = (frag - 0.5 * uRes) / mn;
  float t = uTime * 0.035;

  // ---------- Field: domain-warped silk ----------
  vec3 A = sat(uA, 1.7);
  vec3 B = sat(uB, 1.6);
  vec2 q = vec2(fbm3(vec3(p * 0.55, t)), fbm3(vec3(p * 0.55 + vec2(5.2, 1.3), t + 1.7)));
  vec2 r = vec2(
    fbm3(vec3(p * 0.7 + 1.1 * q + vec2(1.7, 9.2), t * 1.4)),
    fbm3(vec3(p * 0.7 + 1.1 * q + vec2(8.3, 2.8), t * 1.2)));
  float f = fbm3(vec3(p * 0.5 + 1.3 * r, t * 0.8));

  vec2 b1 = vec2(sin(uTime * 0.05) * 0.55, cos(uTime * 0.041) * 0.3 - 0.1);
  vec2 b2 = vec2(cos(uTime * 0.037) * 0.6, sin(uTime * 0.047) * 0.35 + 0.15);
  float bloom1 = exp(-dot(p - b1, p - b1) * 2.0);
  float bloom2 = exp(-dot(p - b2, p - b2) * 2.4);

  vec3 col = uInk;
  col += (A * 0.26 * smoothstep(-0.05, 0.75, f) + B * 0.16 * smoothstep(0.0, 0.7, r.y)
        + A * bloom1 * 0.2 + B * bloom2 * 0.15) * uSilk;
  float silk = pow(1.0 - abs(sin(f * 3.0 + r.x * 1.6 + t * 5.0)), 16.0);
  col += mix(A, B, 0.5) * silk * 0.09 * (0.3 + bloom1 + bloom2) * uSilk;

  float dp = length((frag - uP.xy) / mn);
  col += mix(uA, vec3(1.0), 0.15) * exp(-dp * 2.6) * (0.08 + 0.16 * uGlow);
  col += mix(uA, uB, 0.5) * exp(-length(frag - uMouse) / mn * 3.5) * 0.045;

  float vig = smoothstep(1.25, 0.15, length(p * vec2(0.85, 1.0)));
  col *= mix(0.3, 1.0, vig);
  col *= 1.0 - uDim * 0.6;

  // ---------- Presence: liquid glass, now in the shape of the mark ----------
  vec2 d = frag - uP.xy;
  float R0 = uP.z;
  float ang = atan(d.y, d.x);
  vec2 cs = vec2(cos(ang), sin(ang));
  float n1 = snoise(vec3(cs * 0.9, uTime * 0.28));
  float n2 = snoise(vec3(cs * 2.2, uTime * 0.9 + 4.0));
  float breath = sin(uTime * 1.047) * 0.014;
  // ShopOS: the angular wobble is a third as strong so the mark keeps its drawing
  float R = R0 * (1.0 + breath + 0.01 * n1 + uEnergy * (0.025 * n2 + 0.05) + uAlert * 0.018 * sin(uTime * 6.0));
  vec2 lp = d / max(R, 1.0);
  float sd = mix(length(d) - R, markSd(lp) * R, uShape);
  float aa = 1.2 * uScale + 0.5;
  float inside = (1.0 - smoothstep(-aa, aa, sd)) * uOrb;

  vec3 body = col;
  if (inside > 0.0) {
    // ShopOS: depth and normal come from the distance field: a rounded bevel instead of a sphere
    float h = clamp(-sd / R / 0.13, 0.0, 1.0);
    float zm = sqrt(max(0.0, 1.0 - (1.0 - h) * (1.0 - h)));
    float e = 0.012;
    vec2 g = vec2(markSd(lp + vec2(e, 0.0)) - markSd(lp - vec2(e, 0.0)),
                  markSd(lp + vec2(0.0, e)) - markSd(lp - vec2(0.0, e)));
    g /= max(length(g), 1e-5);
    vec3 Nm = normalize(vec3(g * sqrt(max(0.0, 1.0 - zm * zm)), zm + 0.0001));
    // the sphere, exactly as the original orb
    float rs = clamp(length(lp), 0.0, 1.0);
    float zs = sqrt(max(0.0, 1.0 - rs * rs));
    vec3 Ns = normalize(vec3(lp, zs + 0.0001));
    float z = mix(zs, zm, uShape);
    float rr = sqrt(max(0.0, 1.0 - z * z));
    vec3 N = normalize(mix(Ns, Nm, uShape));
    float fres = pow(1.0 - z, 2.2);
    float rc = clamp(length(lp), 0.0, 1.0);

    float sw = uTime * (0.08 + uSwirl * 0.5) + (1.0 - rc) * uSwirl * 2.2;
    mat2 rot = mat2(cos(sw), -sin(sw), sin(sw), cos(sw));
    vec2 ip = rot * (lp * (1.0 + 0.35 * z));
    float c1 = fbm3(vec3(ip * 1.0, uTime * 0.1));
    float c2 = fbm3(vec3(ip * 1.7 + c1 * 1.2, uTime * 0.16 + 3.0));
    vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 0.9 + c2 * 0.4 + uTime * 0.015));

    body = mix(sat(uA, 1.3), sat(uB, 1.3), smoothstep(-0.45, 0.55, c1));
    body = mix(body, vec3(1.0, 0.97, 0.99), smoothstep(0.15, 0.85, c2) * 0.4);
    body *= 0.62 + 0.5 * z;
    body = mix(body, irid * mix(uA, vec3(1.0), 0.55), fres * 0.6);
    body += mix(uA, vec3(1.0), 0.5) * exp(-rc * 3.0) * (0.12 + 0.4 * uEnergy + 0.2 * uSwirl);

    vec3 L = normalize(vec3(-0.5, 0.6, 0.75));
    float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
    body += vec3(1.0) * spec * 0.55;
    body = mix(body, col * 1.4 + uA * 0.08, (1.0 - z) * 0.25);
    body *= 0.72 + 0.38 * uGlow;

    // ShopOS: thin film from the two iris colours only (the rainbow above holds green), turning slowly
    vec3 film = mix(uA, uB, 0.5 + 0.5 * sin(ang * 2.0 + uTime * 0.35 + c2 * 2.5));
    film = mix(film, vec3(1.0), 0.12);

    // ShopOS: white glass. Colour stays light, caught only at the bevel.
    vec3 wg = mix(vec3(0.74, 0.74, 0.78), vec3(0.97, 0.97, 0.98), z);
    wg += (0.06 + 0.1 * c2) * z;
    wg = mix(wg, film, fres * 0.55);
    wg += vec3(1.0) * spec * 0.6;
    body = mix(body, wg, uBrand * uShape);

    // ShopOS orb: a clear bead. The night shows through, the iris turns on the rim.
    vec3 cg = col * (0.7 + 0.3 * z) + mix(uA, uB, 0.5) * 0.04 * (1.0 + uGlow);
    float band = smoothstep(0.78, 0.99, rr);
    cg += film * band * (0.75 + 0.5 * uGlow) * (0.8 + 0.4 * smoothstep(-0.3, 0.6, c1));
    cg += vec3(1.0) * spec * 0.6;
    cg += film * pow(rr, 2.0) * 0.08;
    body = mix(body, cg, uClear);
  }
  col = mix(col, body, inside);

  float rim = exp(-abs(sd) / (1.5 * uScale + 1.0 + uGlow * 1.5));
  col += mix(vec3(1.0), uA, 0.35) * rim * (0.3 + 0.4 * uGlow) * uOrb;

  float og = exp(-max(sd, 0.0) / (R0 * 0.6)) * (1.0 - inside);
  float alertPulse = uAlert * (0.5 + 0.5 * sin(uTime * 3.2));
  col += mix(uA, uB, 0.3) * og * (0.16 + 0.42 * uGlow + 0.5 * alertPulse) * mix(0.35, 1.0, uOrb);

  col += (hash(frag + fract(uTime * 7.13) * 100.0) - 0.5) * 0.026;
  col = col / (1.0 + col * 0.22);
  gl_FragColor = vec4(col, 1.0);
}
`;

// ---------------------------------------------------------------- Paper Shaders mount (WebGL 2)
SHADERS.paperVert = `#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) {
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) {
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  vec2 objectBoxSize = getBoxSize(1., fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  vec2 imageBoxSize;
  if (u_fit == 1.) {
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) {
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}
`;

// ---------------------------------------------------------------- Paper Shaders Heatmap (WebGL 2)
SHADERS.heatmapFrag = `#version 300 es
precision highp float;

in mediump vec2 v_imageUV;
in mediump vec2 v_objectUV;
out vec4 fragColor;

uniform sampler2D u_image;
uniform float u_time;

uniform vec4 u_colorBack;
uniform vec4 u_colors[10];
uniform float u_colorsCount;

uniform float u_angle;
uniform float u_noise;
uniform float u_innerGlow;
uniform float u_outerGlow;
uniform float u_contour;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

float getImgFrame(vec2 uv, float th) {
  float frame = 1.;
  frame *= smoothstep(0., th, uv.y);
  frame *= 1. - smoothstep(1. - th, 1., uv.y);
  frame *= smoothstep(0., th, uv.x);
  frame *= 1. - smoothstep(1. - th, 1., uv.x);
  return frame;
}

float circle(vec2 uv, vec2 c, vec2 r) {
  return 1. - smoothstep(r[0], r[1], length(uv - c));
}

float lst(float edge0, float edge1, float x) {
  return clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
}

float sst(float edge0, float edge1, float x) {
  return smoothstep(edge0, edge1, x);
}

float shadowShape(vec2 uv, float t, float contour) {
  vec2 scaledUV = uv;
  float posY = mix(-1., 2., t);
  scaledUV.y -= .5;
  float mainCircleScale = sst(0., .8, posY) * lst(1.4, .9, posY);
  scaledUV *= vec2(1., 1. + 1.5 * mainCircleScale);
  scaledUV.y += .5;

  float innerR = .4;
  float outerR = 1. - .3 * (sst(.1, .2, t) * (1. - sst(.2, .5, t)));
  float s = circle(scaledUV, vec2(.5, posY - .2), vec2(innerR, outerR));
  float shapeSizing = sst(.2, .3, t) * sst(.6, .3, t);
  s = pow(s, 1.4);
  s *= 1.2;

  float topFlattener = 0.;
  {
    float pos = posY - uv.y;
    float edge = 1.2;
    topFlattener = lst(-.4, 0., pos) * (1. - sst(.0, edge, pos));
    topFlattener = pow(topFlattener, 3.);
    float topFlattenerMixer = (1. - sst(.0, .3, pos));
    s = mix(topFlattener, s, topFlattenerMixer);
  }

  {
    float visibility = sst(.6, .7, t) * (1. - sst(.8, .9, t));
    float angle = -2. -t * TWO_PI;
    float rightCircle = circle(uv, vec2(.95 - .2 * cos(angle), .4 - .1 * sin(angle)), vec2(.15, .3));
    rightCircle *= visibility;
    s = mix(s, 0., rightCircle);
  }

  {
    float topCircle = circle(uv, vec2(.5, .19), vec2(.05, .25));
    topCircle += 2. * contour * circle(uv, vec2(.5, .19), vec2(.2, .5));
    float visibility = .55 * sst(.2, .3, t) * (1. - sst(.3, .45, t));
    topCircle *= visibility;
    s = mix(s, 0., topCircle);
  }

  float leafMask = circle(uv, vec2(.53, .13), vec2(.08, .19));
  leafMask = mix(leafMask, 0., 1. - sst(.4, .54, uv.x));
  leafMask = mix(0., leafMask, sst(.0, .2, uv.y));
  leafMask *= (sst(.5, 1.1, posY) * sst(1.5, 1.3, posY));
  s += leafMask;

  {
    float visibility = sst(.0, .4, t) * (1. - sst(.6, .8, t));
    s = mix(s, 0., visibility * circle(uv, vec2(.52, .92), vec2(.09, .25)));
  }

  {
    float pos = sst(.0, .6, t) * (1. - sst(.6, 1., t));
    s = mix(s, .5, circle(uv, vec2(.0, 1.2 - .5 * pos), vec2(.1, .3)));
    s = mix(s, .0, circle(uv, vec2(1., .5 + .5 * pos), vec2(.1, .3)));

    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * sst(.7, .5, t)), vec2(.07, .22)));
    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * (1. - sst(.5, .7, t))), vec2(.07, .22)));
    s /= max(1e-4, sst(1., .85, uv.y));
  }

  s = clamp(0., 1., s);
  return s;
}

float blurEdge3x3(sampler2D tex, vec2 uv, vec2 dudx, vec2 dudy, float radius, float centerSample) {
  vec2 texel = 1.0 / vec2(textureSize(tex, 0));
  vec2 r = radius * texel;

  float w1 = 1.0, w2 = 2.0, w4 = 4.0;
  float norm = 16.0;
  float sum = w4 * centerSample;

  sum += w2 * textureGrad(tex, uv + vec2(0.0, -r.y), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(0.0, r.y), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(-r.x, 0.0), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(r.x, 0.0), dudx, dudy).g;

  sum += w1 * textureGrad(tex, uv + vec2(-r.x, -r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(r.x, -r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(-r.x, r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(r.x, r.y), dudx, dudy).g;

  return sum / norm;
}

void main() {
  vec2 uv = v_objectUV + .5;
  uv.y = 1. - uv.y;

  vec2 imgUV = v_imageUV;
  imgUV -= .5;
  imgUV *= 0.5714285714285714;
  imgUV += .5;
  float imgSoftFrame = getImgFrame(imgUV, .03);

  vec4 img = texture(u_image, imgUV);
  vec2 dudx = dFdx(imgUV);
  vec2 dudy = dFdy(imgUV);

  if (img.a == 0.) {
    fragColor = u_colorBack;
    return;
  }

  float t = .1 * u_time;
  t -= .3;

  float tCopy = t + 1. / 3.;
  float tCopy2 = t + 2. / 3.;

  t = mod(t, 1.);
  tCopy = mod(tCopy, 1.);
  tCopy2 = mod(tCopy2, 1.);

  vec2 animationUV = imgUV - vec2(.5);
  float angle = -u_angle * PI / 180.;
  float cosA = cos(angle);
  float sinA = sin(angle);
  animationUV = vec2(
  animationUV.x * cosA - animationUV.y * sinA,
  animationUV.x * sinA + animationUV.y * cosA
  ) + vec2(.5);

  float shape = img[0];

  img[1] = blurEdge3x3(u_image, imgUV, dudx, dudy, 8., img[1]);

  float outerBlur = 1. - mix(1., img[1], shape);
  float innerBlur = mix(img[1], 0., shape);
  float contour = mix(img[2], 0., shape);

  outerBlur *= imgSoftFrame;

  float shadow = shadowShape(animationUV, t, innerBlur);
  float shadowCopy = shadowShape(animationUV, tCopy, innerBlur);
  float shadowCopy2 = shadowShape(animationUV, tCopy2, innerBlur);

  float inner = .8 + .8 * innerBlur;
  inner = mix(inner, 0., shadow);
  inner = mix(inner, 0., shadowCopy);
  inner = mix(inner, 0., shadowCopy2);

  inner *= mix(0., 2., u_innerGlow);

  inner += (u_contour * 2.) * contour;
  inner = min(1., inner);
  inner *= (1. - shape);

  float outer = 0.;
  {
    t *= 3.;
    t = mod(t - .1, 1.);

    outer = .9 * pow(outerBlur, .8);
    float y = mod(animationUV.y - t, 1.);
    float animatedMask = sst(.3, .65, y) * (1. - sst(.65, 1., y));
    animatedMask = .5 + animatedMask;
    outer *= animatedMask;
    outer *= mix(0., 5., pow(u_outerGlow, 2.));
    outer *= imgSoftFrame;
  }

  inner = pow(inner, 1.2);
  float heat = clamp(inner + outer, 0., 1.);

  heat += (.005 + .35 * u_noise) * (fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453123) - .5);

  float mixer = heat * u_colorsCount;
  vec4 gradient = u_colors[0];
  gradient.rgb *= gradient.a;
  float outerShape = 0.;
  for (int i = 1; i < 11; i++) {
    if (i > int(u_colorsCount)) break;
    float m = clamp(mixer - float(i - 1), 0., 1.);
    if (i == 1) {
      outerShape = m;
    }
    vec4 c = u_colors[i - 1];
    c.rgb *= c.a;
    gradient = mix(gradient, c, m);
  }

  vec3 color = gradient.rgb * outerShape;
  float opacity = gradient.a * outerShape;

  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  color = color + bgColor * (1.0 - opacity);
  opacity = opacity + u_colorBack.a * (1.0 - opacity);

  color += .02 * (fract(sin(dot(uv + 1., vec2(12.9898, 78.233))) * 43758.5453123) - .5);

  fragColor = vec4(color, opacity);
}
`;
