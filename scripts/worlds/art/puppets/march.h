/* A small picture maker for things that look handmade: felt, yarn, buttons, crepe paper.
   Every shape is a formula for "how far away is the surface", and light is worked out dot by dot.
   Used by quilt.c (The Quilting Bee) and pinata.c (Piñata Drop). See README.md in this folder. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z) { v3 r = {x, y, z}; return r; }
static inline v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline v3 mul(v3 a, float k) { return V(a.x * k, a.y * k, a.z * k); }
static inline v3 had(v3 a, v3 b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline v3 cross(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float len(v3 a) { return sqrtf(dot(a, a)); }
static inline v3 norm(v3 a) { float l = len(a); return l > 1e-9f ? mul(a, 1 / l) : V(0, 1, 0); }
static inline float clampf(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static inline float sat(float v) { return clampf(v, 0, 1); }
static inline float mixf(float a, float b, float k) { return a + (b - a) * k; }
static inline v3 mix3(v3 a, v3 b, float k) { return add(mul(a, 1 - k), mul(b, k)); }
static inline float smooth(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static inline v3 rx(v3 p, float a) { float c = cosf(a), s = sinf(a); return V(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
static inline v3 ry(v3 p, float a) { float c = cosf(a), s = sinf(a); return V(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
static inline v3 rz(v3 p, float a) { float c = cosf(a), s = sinf(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
#define PI 3.14159265f
#define TAU 6.2831853f

/* ---------- dice and noise ---------- */
static inline uint32_t hash_u(uint32_t x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
static inline float hash_i(int x, int y, int z) { return (hash_u((uint32_t)x * 73856093U ^ (uint32_t)y * 19349663U ^ (uint32_t)z * 83492791U) & 0xffffff) / 16777216.0f; }
static uint32_t dice = 1;
static inline float roll(void) { dice = dice * 1664525U + 1013904223U; return (dice >> 8) / 16777216.0f; }
static float noise(v3 p) {
  int x = (int)floorf(p.x), y = (int)floorf(p.y), z = (int)floorf(p.z);
  float fx = p.x - x, fy = p.y - y, fz = p.z - z;
  float u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
#define H(a, b, c) hash_i(x + a, y + b, z + c)
  float r = mixf(mixf(mixf(H(0, 0, 0), H(1, 0, 0), u), mixf(H(0, 1, 0), H(1, 1, 0), u), v), mixf(mixf(H(0, 0, 1), H(1, 0, 1), u), mixf(H(0, 1, 1), H(1, 1, 1), u), v), w);
#undef H
  return r;
}
static float fbm(v3 p, int n) { float s = 0, a = 0.5f; for (int i = 0; i < n; i++) { s += a * noise(p); p = add(mul(p, 2.03f), V(17.1f, 3.7f, 9.2f)); a *= 0.5f; } return s; }

/* ---------- shapes ---------- */
static inline float sphere(v3 p, float r) { return len(p) - r; }
static inline float egg(v3 p, float a, float b, float c) { /* an ellipsoid */
  float k0 = len(V(p.x / a, p.y / b, p.z / c)), k1 = len(V(p.x / (a * a), p.y / (b * b), p.z / (c * c)));
  return k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -fminf(a, fminf(b, c));
}
static inline float pill(v3 p, v3 a, v3 b, float ra, float rb) { /* a stick, thicker at one end */
  v3 pa = sub(p, a), ba = sub(b, a); float h = sat(dot(pa, ba) / fmaxf(1e-6f, dot(ba, ba)));
  return len(sub(pa, mul(ba, h))) - mixf(ra, rb, h);
}
static inline float ring(v3 p, float R, float r) { float q = sqrtf(p.x * p.x + p.z * p.z) - R; return sqrtf(q * q + p.y * p.y) - r; } /* lies flat */
static inline float box(v3 p, float a, float b, float c, float r) {
  float x = fabsf(p.x) - a + r, y = fabsf(p.y) - b + r, z = fabsf(p.z) - c + r;
  return len(V(fmaxf(x, 0), fmaxf(y, 0), fmaxf(z, 0))) + fminf(fmaxf(x, fmaxf(y, z)), 0) - r;
}
static inline float drum(v3 p, float R, float h, float r) { /* a coin standing on its flat side; y is up */
  float x = sqrtf(p.x * p.x + p.z * p.z) - R + r, y = fabsf(p.y) - h + r;
  return fminf(fmaxf(x, y), 0) + sqrtf(fmaxf(x, 0) * fmaxf(x, 0) + fmaxf(y, 0) * fmaxf(y, 0)) - r;
}
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * k * 0.25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }

/* ---------- what things are made of ---------- */
enum { FELT, BEAD, YARN, THREAD, PLASTIC, METAL, KNIT, CREPE, WOOD, FOIL, CLOTH, PAPER, WET };
typedef struct { v3 c; int kind; float a, b; } Mat;
#define MATS 96
static Mat mats[MATS]; static int nmats;
static inline float lin1(float v) { return v <= 0.04045f ? v / 12.92f : powf((v + 0.055f) / 1.055f, 2.4f); }
static v3 hexc(uint32_t h) { return V(lin1((h >> 16 & 255) / 255.0f), lin1((h >> 8 & 255) / 255.0f), lin1((h & 255) / 255.0f)); }
/** Adds a material and gives back its number. */
static int mat(uint32_t color, int kind, float a, float b) { if (nmats >= MATS) { fprintf(stderr, "too many materials\n"); exit(1); } mats[nmats] = (Mat){hexc(color), kind, a, b}; return nmats++; }

/** The nearest thing so far, what it is made of, and two numbers a shape can leave for its own pattern. */
typedef struct { float d; int m; float u, v; } Near;
static __thread Near N;
#define PUT(dist, which) do { float d_ = (dist); if (d_ < N.d) { N.d = d_; N.m = (which); N.u = 0; N.v = 1; } } while (0)
#define PUTUV(dist, which, uu, vv) do { float d_ = (dist); if (d_ < N.d) { N.d = d_; N.m = (which); N.u = (uu); N.v = (vv); } } while (0)
/** Joins softly with whatever is already there. */
#define MELT(dist, which, k) do { float d_ = (dist); float n_ = smin(N.d, d_, (k)); if (d_ < N.d) N.m = (which); N.d = n_; } while (0)

typedef void (*Shape)(v3 p);
static Shape shape;
static v3 hold = {0, 16, 0}; static float holdr = 0; /* a ball that everything fits in; outside it there is nothing to work out */
static inline float dist(v3 p) {
  N.d = 1e9f; N.m = -1; N.u = N.v = 0;
  if (holdr > 0) { float b = len(sub(p, hold)) - holdr; if (b > 1.5f) return N.d = b; }
  shape(p); return N.d;
}

/* ---------- the camera, the light and one picture ---------- */
typedef struct {
  float w, h, ax, ay, ppu; /* size and anchor in game units, dots per unit */
  float tilt;              /* how far the camera looks down, in radians */
  float ground;            /* how dark the shadow on the ground is; 0 for none */
  float fuzz;              /* how hairy felt and yarn are */
  int aa;                  /* rays per dot, along one side */
  int seed;
  v3 key, keyc, sky, bounce, rimd, rimc;
} Shot;
static Shot S;
static void studio(void) {
  S.aa = 3; S.tilt = 0.5f; S.ground = 0.5f; S.fuzz = 1; S.seed = 1;
  S.key = norm(V(-0.52f, 0.78f, 0.62f)); S.keyc = V(2.15f, 1.96f, 1.66f);
  S.sky = V(0.50f, 0.56f, 0.72f); S.bounce = V(0.34f, 0.26f, 0.20f);
  S.rimd = norm(V(0.7f, 0.35f, -0.65f)); S.rimc = V(0.55f, 0.62f, 0.85f);
}
static v3 normal(v3 p, float e) {
  float a = dist(V(p.x + e, p.y - e, p.z - e)), b = dist(V(p.x - e, p.y - e, p.z + e)), c = dist(V(p.x - e, p.y + e, p.z - e)), d = dist(V(p.x + e, p.y + e, p.z + e));
  return norm(V(a - b - c + d, -a - b + c + d, -a + b - c + d));
}
static __thread uint32_t speck_ = 1;
static inline float jitter(void) { speck_ = speck_ * 1664525U + 1013904223U; return (speck_ >> 8) / 16777216.0f; }
/** How much light gets from the lamp to a point. Starts at a slightly different spot each time, so no rings show. */
static float shadow(v3 p, v3 l, float soft, float skip) {
  float r = 1, t = skip + 0.7f * jitter(), was = 1e9f;
  for (int i = 0; i < 48 && t < 80; i++) {
    float h = dist(add(p, mul(l, t))); if (N.m < 0) { if (dot(sub(hold, add(p, mul(l, t))), l) < 0) break; t += fmaxf(h, 1); was = 1e9f; continue; }
    if (h < 0.015f) return 0; float y = h * h / (2 * was), d = sqrtf(fmaxf(h * h - y * y, 0)); r = fminf(r, soft * d / fmaxf(0.01f, t - y)); was = h; t += clampf(h * 0.8f, 0.25f, 4);
  }
  r = sat(r); return r * r * (3 - 2 * r);
}
static float ambient(v3 p, v3 n) { float o = 0, k = 1, j = 0.8f + 0.4f * jitter(); for (int i = 1; i <= 5; i++) { float h = (0.23f * i * i + 0.25f) * j, d = dist(add(p, mul(n, h))); if (N.m >= 0) o += (h - d) * k; k *= 0.62f; } return sat(1 - 0.42f * o / j); }
/** The room, as a shiny thing sees it: a big soft window, a warm lamp and a dark floor. */
static v3 room(v3 r) {
  float up = r.y * 0.5f + 0.5f;
  v3 c = mix3(V(0.10f, 0.08f, 0.09f), V(0.42f, 0.46f, 0.60f), smooth(0.25f, 0.95f, up));
  float a = r.x * -0.52f + r.y * 0.62f + r.z * 0.58f; c = add(c, mul(V(3.4f, 3.0f, 2.5f), smooth(0.90f, 0.95f, a)));
  c = add(c, mul(V(0.75f, 0.45f, 0.25f), smooth(0.65f, 0.95f, dot(r, norm(V(0.8f, 0.1f, 0.5f))))));
  return c;
}
/** Bends the surface a little, the way fibers and folds do. */
static v3 bump(v3 n, v3 p, float freq, float much) {
  float e = 0.35f; v3 q = mul(p, freq);
  float a = fbm(q, 3), bx = fbm(add(q, V(e, 0, 0)), 3), by = fbm(add(q, V(0, e, 0)), 3), bz = fbm(add(q, V(0, 0, e)), 3);
  v3 g = V(bx - a, by - a, bz - a); g = sub(g, mul(n, dot(g, n)));
  return norm(sub(n, mul(g, much / e)));
}
typedef struct { v3 c; int kind; v3 n; int hit; } Dot;

static v3 shade(v3 p, v3 view, Near at, v3 *nout) {
  Mat m = mats[at.m]; v3 base = m.c; v3 n = normal(p, 0.09f); *nout = n; v3 g = n;
  float gloss = 0, shine = 20, wrap = 0.0f, mirror = 0, rim = 0.5f;
  switch (m.kind) {
    case FELT: { float w = fbm(mul(p, 0.42f), 3), f = fbm(V(p.x * 1.7f + 40, p.y * 1.7f, p.z * 1.7f), 2); base = mul(base, 0.80f + 0.30f * w + 0.26f * f); n = bump(n, p, 0.95f, 0.75f); wrap = 0.32f; rim = 1.25f; break; }
    case YARN: { float s = 0.5f + 0.5f * sinf(at.u), f = noise(mul(p, 2.4f)); base = mul(base, (0.66f + 0.40f * powf(s, 0.8f)) * (0.90f + 0.2f * f) * at.v); n = bump(n, p, 1.6f, 0.45f); wrap = 0.25f; rim = 1.0f; break; }
    case THREAD: { float s = 0.5f + 0.5f * sinf(at.u); base = mul(base, 0.72f + 0.4f * s); gloss = 0.28f; shine = 14; wrap = 0.15f; break; }
    case KNIT: base = mul(base, at.v * (0.92f + 0.16f * noise(mul(p, 2.2f)))); n = bump(n, p, 1.4f, 0.4f); wrap = 0.28f; rim = 1.0f; break;
    case BEAD: gloss = 1.3f; shine = 90; mirror = 0.10f; break;
    case PLASTIC: base = mul(base, 0.94f + 0.12f * noise(mul(p, 0.3f))); gloss = 0.55f; shine = 46; mirror = 0.05f; wrap = 0.12f; break;
    case METAL: mirror = 0.80f; gloss = 0.7f; shine = 60; break;
    case FOIL: n = bump(n, p, 0.8f, 0.9f); mirror = 0.7f; gloss = 0.7f; shine = 50; break;
    case WOOD: { float g1 = fbm(V(p.x * 0.35f, p.y * 2.6f, p.z * 2.6f), 3); base = mul(base, 0.72f + 0.55f * g1); gloss = 0.14f; shine = 18; wrap = 0.1f; break; }
    case CREPE: { float f = fbm(V(p.x * 2.2f, p.y * 0.8f, p.z * 2.2f), 2); base = mul(base, at.v * (0.86f + 0.26f * f)); wrap = 0.42f; rim = 0.6f; n = bump(n, p, 1.3f, 0.35f); break; }
    case PAPER: base = mul(base, 0.95f + 0.1f * fbm(mul(p, 1.2f), 2)); wrap = 0.3f; break;
    case CLOTH: { float t = 0.5f + 0.5f * sinf(p.x * 5.2f) * sinf(p.y * 5.2f); base = mul(base, 0.90f + 0.14f * t); wrap = 0.25f; rim = 0.8f; break; }
    case WET: { float w = fbm(mul(p, 0.3f), 3); base = mul(base, 0.75f + 0.5f * w); n = bump(n, p, 0.7f, 0.55f); gloss = 0.5f; shine = 24; wrap = 0.18f; mirror = 0.05f; break; }
  }
  float nl = dot(n, S.key), soft = m.kind == FELT || m.kind == YARN || m.kind == KNIT || m.kind == CREPE ? 7 : 10;
  float lit = sat((nl + wrap) / (1 + wrap)); if (lit > 0) lit *= mixf(0.10f, 1, shadow(add(p, mul(g, m.kind == CREPE ? 0.8f : 0.35f)), S.key, soft, m.kind == CREPE ? 2.6f : 0.35f));
  float ao = ambient(p, g), up = 0.5f + 0.5f * n.y;
  v3 light = add(mul(S.keyc, lit), mul(add(mul(S.sky, up), mul(S.bounce, 1 - up)), ao));
  v3 c = had(base, light); v3 to = mul(view, -1); float edge = 1 - sat(dot(n, to));
  /* light that catches the loose fibers at the edge */
  c = add(c, mul(had(add(mul(base, 0.75f), V(0.05f, 0.05f, 0.05f)), S.rimc), rim * powf(edge, 2.6f) * ao * (0.45f + 0.75f * sat(dot(n, S.rimd) + 0.35f))));
  if (mirror > 0) { v3 r = sub(view, mul(n, 2 * dot(view, n))); float fr = mirror + (1 - mirror) * powf(edge, 5) * 0.6f; v3 e = mul(room(r), 0.35f + 0.65f * ao); c = add(mul(c, 1 - fr), mul(m.kind == METAL || m.kind == FOIL ? had(e, add(mul(base, 0.85f), V(0.15f, 0.15f, 0.15f))) : e, fr)); }
  if (gloss > 0) { v3 h = norm(add(S.key, to)); c = add(c, mul(S.keyc, gloss * powf(sat(dot(n, h)), shine) * (0.25f + 0.75f * lit))); }
  return c;
}
static inline float srgb(float v) { v = v <= 0 ? 0 : v; v = v / (1 + 0.16f * v); /* rolls off the brightest spots */ return sat(v <= 0.0031308f ? 12.92f * v : 1.055f * powf(v, 1 / 2.4f) - 0.055f); }

/** Draws the shape into `out` (RGBA, 8 bits, not multiplied). */
static void render(uint8_t *out, int stride, Shape s) {
  shape = s; int W = (int)lroundf(S.w * S.ppu), H = (int)lroundf(S.h * S.ppu); float px = 1 / S.ppu;
  float ct = cosf(S.tilt), st = sinf(S.tilt); v3 view = V(0, -st, -ct), right = V(1, 0, 0), up = V(0, ct, -st);
  float *f = calloc((size_t)W * H * 4, sizeof(float)); Dot *g = calloc((size_t)W * H, sizeof(Dot));
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float r = 0, gg = 0, b = 0, a = 0, dark = -1; int hits = 0;
    /* one ray first: most of a picture is empty */
    for (int k = 0; k < S.aa * S.aa; k++) {
      float sx = (x + (k % S.aa + 0.5f) / S.aa) * px - S.ax, sy = S.ay - (y + (k / S.aa + 0.5f) / S.aa) * px;
      v3 o = add(add(mul(right, sx), mul(up, sy)), mul(view, -90)); float t = 0, near = 1e9f; int hit = 0;
      for (int i = 0; i < 130 && t < 190; i++) { float d = dist(add(o, mul(view, t))); if (d < near) near = d; if (d < 0.012f) { hit = 1; break; } t += d * 0.86f; }
      if (hit) { v3 p = add(o, mul(view, t)); dist(p); Near at = N; if (at.m >= 0) { v3 n, c = shade(p, view, at, &n); r += c.x; gg += c.y; b += c.z; a += 1; hits++; if (k == S.aa * S.aa / 2 || !g[y * W + x].hit) g[y * W + x] = (Dot){c, mats[at.m].kind, n, 1}; } }
      else if (S.ground > 0) { /* the shadow it throws on the cloth, worked out once for each dot */
        if (dark < 0) { dark = 0; float tg = st > 0.05f ? o.y / st : -1; if (tg > 0) { v3 q = add(o, mul(view, tg)); q.y = 0.02f; float sh = 1 - shadow(q, S.key, 5, 0.35f), cl = 1 - ambient(q, V(0, 1, 0)); dark = S.ground * sat(sh * 0.62f + cl * 0.75f); } }
        a += dark;
      } else if (k == 0 && near > px * 6) break;
    }
    float n = (float)(S.aa * S.aa); float *q = f + (y * W + x) * 4; q[0] = r / n; q[1] = gg / n; q[2] = b / n; q[3] = a / n; (void)hits;
  }
  /* loose fibers: short soft lines that stand off the edge, and lie on the wool */
  if (S.fuzz > 0) {
    dice = (uint32_t)S.seed * 2654435761U + 7; float *line = f; float one = S.ppu / 4.5f;
    for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) {
      Dot *d = g + y * W + x; if (!d->hit || (d->kind != FELT && d->kind != YARN && d->kind != KNIT)) continue;
      int edge = !g[y * W + x - 1].hit || !g[y * W + x + 1].hit || !g[(y - 1) * W + x].hit || !g[(y + 1) * W + x].hit;
      float lim = edge ? 0.62f : (d->kind == FELT ? 0.085f : 0.03f); if (roll() > lim * S.fuzz) continue;
      float nx = d->n.x, ny = -(d->n.y * ct - d->n.z * st), l = sqrtf(nx * nx + ny * ny) + 1e-4f, ang = edge ? atan2f(ny / l, nx / l) + (roll() - 0.5f) * 2.0f : roll() * TAU;
      float L = (edge ? 1.4f + 3.4f * roll() * roll() : 2.0f + 3.0f * roll()) * one, al = edge ? 0.30f + 0.38f * roll() : 0.10f + 0.12f * roll(), sh = edge ? 0.9f + 0.45f * roll() : roll() < 0.6f ? 1.5f : 0.45f, bend = (roll() - 0.5f) * 0.9f;
      float cx = x + 0.5f, cy = y + 0.5f; v3 c = mul(d->c, sh); int steps = (int)(L * 2) + 1;
      for (int i = 0; i <= steps; i++) {
        float k = (float)i / steps, A = ang + bend * k; cx += cosf(A) * 0.5f; cy += sinf(A) * 0.5f; float aa = al * (1 - k * 0.8f) * 0.6f;
        int ix = (int)floorf(cx - 0.5f), iy = (int)floorf(cy - 0.5f); float fx = cx - 0.5f - ix, fy = cy - 0.5f - iy;
        for (int j = 0; j < 4; j++) { int qx = ix + (j & 1), qy = iy + (j >> 1); if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue; float w = aa * ((j & 1) ? fx : 1 - fx) * ((j >> 1) ? fy : 1 - fy); float *q = line + (qy * W + qx) * 4; q[0] = c.x * w + q[0] * (1 - w); q[1] = c.y * w + q[1] * (1 - w); q[2] = c.z * w + q[2] * (1 - w); q[3] = w + q[3] * (1 - w); }
      }
    }
  }
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float *q = f + (y * W + x) * 4; uint8_t *o = out + y * stride + x * 4; float a = sat(q[3]); if (a < 0.004f) { o[0] = o[1] = o[2] = o[3] = 0; continue; } for (int c = 0; c < 3; c++) o[c] = (uint8_t)(srgb(q[c] / a) * 255 + 0.5f); o[3] = (uint8_t)(a * 255 + 0.5f); }
  free(f); free(g);
}
