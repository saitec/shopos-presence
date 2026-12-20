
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

  // two slow aurora blooms carry most of the mood color
  vec2 b1 = vec2(sin(uTime * 0.05) * 0.55, cos(uTime * 0.041) * 0.3 - 0.1);
  vec2 b2 = vec2(cos(uTime * 0.037) * 0.6, sin(uTime * 0.047) * 0.35 + 0.15);
  float bloom1 = exp(-dot(p - b1, p - b1) * 2.0);
  float bloom2 = exp(-dot(p - b2, p - b2) * 2.4);

  vec3 col = uInk;
  // The silk pattern is off (uSilk = 0): the orb's own heat field is the ground now.
  col += (A * 0.26 * smoothstep(-0.05, 0.75, f) + B * 0.16 * smoothstep(0.0, 0.7, r.y)
        + A * bloom1 * 0.2 + B * bloom2 * 0.15) * uSilk;
  float silk = pow(1.0 - abs(sin(f * 3.0 + r.x * 1.6 + t * 5.0)), 16.0);
  col += mix(A, B, 0.5) * silk * 0.09 * (0.3 + bloom1 + bloom2) * uSilk;

  // light pools around the Presence and follows the cursor
  float dp = length((frag - uP.xy) / mn);
  col += mix(uA, vec3(1.0), 0.15) * exp(-dp * 2.6) * (0.08 + 0.16 * uGlow);
  col += mix(uA, uB, 0.5) * exp(-length(frag - uMouse) / mn * 3.5) * 0.045;

  float vig = smoothstep(1.25, 0.15, length(p * vec2(0.85, 1.0)));
  col *= mix(0.3, 1.0, vig);
  col *= 1.0 - uDim * 0.6;

  // ---------- Presence: liquid glass ----------
  vec2 d = frag - uP.xy;
  float dist = length(d);
  float R0 = uP.z;
  float ang = atan(d.y, d.x);
  vec2 cs = vec2(cos(ang), sin(ang));
  float n1 = snoise(vec3(cs * 0.9, uTime * 0.28));
  float n2 = snoise(vec3(cs * 2.2, uTime * 0.9 + 4.0));
  float breath = sin(uTime * 1.047) * 0.014;
  float R = R0 * (1.0 + breath + 0.03 * n1 + uEnergy * (0.08 * n2 + 0.05) + uAlert * 0.018 * sin(uTime * 6.0));
  float sd = dist - R;
  float aa = 1.2 * uScale + 0.5;
  float inside = (1.0 - smoothstep(-aa, aa, sd)) * uOrb;

  vec3 body = col;
  if (inside > 0.0) {
    vec2 lp = d / max(R, 1.0);
    float rr = clamp(length(lp), 0.0, 1.0);
    float z = sqrt(max(0.0, 1.0 - rr * rr));
    vec3 N = normalize(vec3(lp, z + 0.0001));
    float fres = pow(1.0 - z, 2.2);

    float sw = uTime * (0.08 + uSwirl * 0.5) + (1.0 - rr) * uSwirl * 2.2;
    mat2 rot = mat2(cos(sw), -sin(sw), sin(sw), cos(sw));
    vec2 ip = rot * (lp * (1.0 + 0.35 * z));
    float c1 = fbm3(vec3(ip * 1.0, uTime * 0.1));
    float c2 = fbm3(vec3(ip * 1.7 + c1 * 1.2, uTime * 0.16 + 3.0));
    vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 0.9 + c2 * 0.4 + uTime * 0.015));

    body = mix(sat(uA, 1.3), sat(uB, 1.3), smoothstep(-0.45, 0.55, c1));
    body = mix(body, vec3(1.0, 0.97, 0.99), smoothstep(0.15, 0.85, c2) * 0.4);
    body *= 0.62 + 0.5 * z;
    body = mix(body, irid * mix(uA, vec3(1.0), 0.55), fres * 0.6);
    body += mix(uA, vec3(1.0), 0.5) * exp(-rr * 3.0) * (0.12 + 0.4 * uEnergy + 0.2 * uSwirl);

    vec3 L = normalize(vec3(-0.5, 0.6, 0.75));
    float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
    body += vec3(1.0) * spec * 0.55;
    body = mix(body, col * 1.4 + uA * 0.08, (1.0 - z) * 0.25);
    body *= 0.72 + 0.38 * uGlow;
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
