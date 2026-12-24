/* The Quilting Bee: needle felt, yarn, thimbles and buttons. One game unit is one unit here; feet stand at y = 0 and faces look at z. */
#include "march.h"

/* ---------- colors ---------- */
static int BROWN, CREAM, PINK, NOSE, RED, BLACK, WHITE, YELLOW, INK, AMBER, AMBERD, GOLD, GREY, GREYD, GREEN, GREEND, STRIPE, TAN, TAND, ROSE, SILVER, STEEL, MINT, BUTTON[5], YARNS[6], WARM, ELASTIC, TAPE, WINGS, HOLE, NEEDLE, HEARTC, KNITA, KNITB, WOODC, TONGUE;
static void colors(void) {
  BROWN = mat(0xb08259, FELT, 0, 0); CREAM = mat(0xf1e2c9, FELT, 0, 0); PINK = mat(0xeda49c, FELT, 0, 0); NOSE = mat(0xd9606a, THREAD, 0, 0); RED = mat(0xcf4038, FELT, 0, 0); BLACK = mat(0x0d0a0c, BEAD, 0, 0); WHITE = mat(0xfaf4e8, FELT, 0, 0);
  YELLOW = mat(0xf6bd33, FELT, 0, 0); INK = mat(0x2c2430, FELT, 0, 0); AMBER = mat(0xb9743c, FELT, 0, 0); AMBERD = mat(0x8a4f2a, FELT, 0, 0); GOLD = mat(0xf2b233, PLASTIC, 0, 0); GREY = mat(0x9a97a3, FELT, 0, 0); GREYD = mat(0x5d5a68, FELT, 0, 0);
  GREEN = mat(0x86b866, FELT, 0, 0); GREEND = mat(0x4a7a48, FELT, 0, 0); STRIPE = mat(0xe04a34, FELT, 0, 0); TAN = mat(0xd8a98a, FELT, 0, 0); TAND = mat(0xa97a68, FELT, 0, 0); ROSE = mat(0xe58d86, FELT, 0, 0);
  SILVER = mat(0xcfd6e2, METAL, 0, 0); STEEL = mat(0xaab4c6, METAL, 0, 0); MINT = mat(0x63c4ae, FELT, 0, 0); WARM = mat(0xf0975a, FELT, 0, 0); ELASTIC = mat(0x3fae9c, THREAD, 0, 0); TAPE = mat(0xf7d154, CLOTH, 0, 0); WINGS = mat(0xeef4fa, FELT, 0, 0); HOLE = mat(0x1a1016, FELT, 0, 0);
  NEEDLE = mat(0xc98f58, WOOD, 0, 0); HEARTC = mat(0xe3445a, FELT, 0, 0); KNITA = mat(0xe8dcc6, KNIT, 0, 0); KNITB = mat(0xd4504a, KNIT, 0, 0); WOODC = mat(0xb27a48, WOOD, 0, 0); TONGUE = mat(0xf07f8e, FELT, 0, 0);
  uint32_t b[5] = {0xe2574c, 0x3fa7c4, 0xf3b93b, 0x5fb36b, 0xf4efe4}; for (int i = 0; i < 5; i++) BUTTON[i] = mat(b[i], PLASTIC, 0, 0);
  uint32_t y[6] = {0x2fa79b, 0xf0559a, 0x8a63d8, 0xf5893a, 0x6fa7e8, 0xe9d25a}; for (int i = 0; i < 6; i++) YARNS[i] = mat(y[i], YARN, 0, 0);
}

/* ---------- pose ---------- */
static float T, A, B; static int K, I; /* T: where in a loop (0 to 1). A, B: how far into a move. K: which one. */
static float cy_(float o) { return sinf((T + o) * TAU); }

/* ---------- small parts ---------- */
static float stitch(v3 p, v3 a, v3 b, float r) { return pill(p, a, b, r, r); }
/** A line of thread that sags or bows between two points. */
static float bow(v3 p, v3 a, v3 b, v3 mid, float r) { float d = 1e9f; v3 last = a; for (int i = 1; i <= 6; i++) { float k = i / 6.0f; v3 q = add(add(mul(a, (1 - k) * (1 - k)), mul(mid, 2 * k * (1 - k))), mul(b, k * k)); d = fminf(d, pill(p, last, q, r, r)); last = q; } return d; }
static void eye(v3 p, float x, float y, float z, float r, float shut) {
  if (shut > 0.5f) { PUTUV(bow(p, V(x - r, y, z), V(x + r, y, z), V(x, y - r * 1.3f, z + 0.5f), 0.42f), INK, 0, 0); return; }
  PUT(egg(sub(p, V(x, y, z)), r, r * 1.12f, r * 0.8f), BLACK);
}
static void button(v3 p, float R, int m) { /* faces z */
  v3 q = V(p.x, p.z, p.y); float d = drum(q, R, R * 0.20f, R * 0.12f); d = fminf(d, ring(sub(q, V(0, R * 0.14f, 0)), R * 0.86f, R * 0.15f));
  for (int i = 0; i < 4; i++) { float a = PI / 4 + i * PI / 2; d = fmaxf(d, -(len(V(q.x - cosf(a) * R * 0.32f, 0, q.z - sinf(a) * R * 0.32f)) - R * 0.13f)); }
  PUT(d, m);
}
/** Yarn wound around a ball. `wraps` turns of five strands each. */
static v3 turn[40]; static float lift[40], off[40]; static int wound = 0;
static void wind(int seed) { dice = seed * 7919 + 3; for (int i = 0; i < 40; i++) { float z = roll() * 2 - 1, a = roll() * TAU, r = sqrtf(1 - z * z); turn[i] = V(r * cosf(a), r * sinf(a), z); lift[i] = roll(); off[i] = roll() * 2 - 1; } wound = seed; }
static void yarn(v3 p, float R, float r, int wraps, const int *cols, int ncols) {
  float l = len(p); if (l > R + r * 6) { PUT(l - R - r * 2, cols[0]); return; }
  PUTUV(l - (R - r * 0.9f), cols[0], 1.2f, 0.45f);
  for (int i = 0; i < wraps; i++) {
    v3 n = turn[i]; float h = dot(p, n), o = off[i] * R * 0.62f, gap = r * 1.9f; float k = clampf(roundf((h - o) / gap), -2, 2), hc = o + k * gap, RR = R + (lift[i] - 0.3f) * r * 1.6f, Ri = RR * RR - hc * hc; if (Ri < 1) continue; Ri = sqrtf(Ri);
    float rad = sqrtf(fmaxf(l * l - h * h, 0)), dx = rad - Ri, dy = h - hc, d = sqrtf(dx * dx + dy * dy) - r; if (d >= N.d) continue;
    v3 a = norm(fabsf(n.y) < 0.9f ? cross(n, V(0, 1, 0)) : cross(n, V(1, 0, 0))), b = cross(n, a); float th = atan2f(dot(p, b), dot(p, a));
    PUTUV(d, cols[i % ncols], th * Ri / r * 0.9f + atan2f(dy, dx) * 2, 0.86f + 0.26f * lift[(i * 7 + (int)(k + 2)) % 40]);
  }
}
static float strand(v3 p, v3 a, v3 b, v3 mid, float r) { return bow(p, a, b, mid, r); }

/* ---------- the helpers ---------- */
static void cotton(v3 p) { /* a rabbit whose ears are a slingshot. A: how far the elastic is pulled, B: how far it has snapped */
  float br = cy_(0) * 0.35f, sn = B, pull = A; v3 q = p; q.y -= br * 0.3f;
  PUT(egg(sub(q, V(0, 9, 0)), 8.6f, 9.2f + br, 7.6f), BROWN); PUT(egg(sub(q, V(0, 8.6f, 2.4f)), 5.8f, 7.0f, 6.2f), CREAM);
  for (int s = -1; s <= 1; s += 2) { PUT(egg(sub(q, V(s * 5.4f, 2.2f, 6.4f)), 3.7f, 2.3f, 5.4f), BROWN); PUT(pill(q, V(s * 7.2f, 13.4f, 2.5f), V(s * 8.4f, 8.4f, 6.4f), 2.1f, 2.4f), BROWN); }
  PUT(ring(sub(q, V(0, 16.4f, 0.6f)), 6.2f, 1.7f), RED); PUT(egg(rz(sub(q, V(0, 14.2f, 7.4f)), 0), 2.6f, 2.8f, 1.3f), RED);
  v3 h = sub(q, V(0, 24.4f + sn * 0.8f - pull * 0.8f, 1)); h = rx(h, -pull * 0.10f + sn * 0.1f);
  PUT(egg(h, 10.6f, 9.2f, 9.0f), BROWN); for (int s = -1; s <= 1; s += 2) MELT(egg(sub(h, V(s * 3.3f, -3.2f, 6.6f)), 3.9f, 3.1f, 3.4f), CREAM, 0.5f);
  for (int s = -1; s <= 1; s += 2) {
    v3 e = sub(h, V(s * 4.6f, 7.2f, -0.6f)); e = rz(e, s * (0.24f - pull * 0.16f + sn * 0.12f)); e = rx(e, pull * 0.42f - sn * 0.5f);
    PUT(egg(sub(e, V(0, 9.4f, 0)), 3.5f, 10.6f, 2.0f), BROWN); PUT(egg(sub(e, V(0, 9.0f, 1.2f)), 2.1f, 8.4f, 1.4f), PINK);
    eye(h, s * 4.5f, 0.9f, 7.9f, 2.1f, sn > 0.3f && sn < 0.99f ? 1 : 0);
  }
  PUTUV(egg(sub(h, V(0, -1.7f, 9.6f)), 1.7f, 1.15f, 1.1f), NOSE, h.x * 6, 0);
  for (int s = -1; s <= 1; s += 2) PUT(bow(h, V(0, -3.0f, 10.0f), V(s * 2.9f, -3.3f, 9.4f), V(s * 1.6f, -5.4f, 10.0f), 0.34f), INK);
  /* the elastic between the ears, and the button in it */
  float ex = 7.6f - pull * 1.6f + sn * 1.2f, ey = 24.6f - pull * 0.5f, ez = -0.6f - pull * 5.5f + sn * 4; v3 a = V(-ex, ey, ez), b = V(ex, ey, ez), m = V(0, ey + (pull > 0 ? -pull * 15 : 0) + sn * 9 - 2.4f, ez + pull * 16 + 1);
  PUTUV(bow(h, a, b, m, 0.62f), ELASTIC, h.x * 3, 0);
  if (K == 1) button(sub(h, V(0, (ey + m.y) * 0.5f, (ez + m.z) * 0.5f + 1.6f)), 4.2f, BUTTON[I % 4]);
}
static void buzz(v3 p) { /* the bumblebee who brings buttons. T: wings and bobbing. A: handing one over */
  v3 q = sub(p, V(0, 17 + cy_(0) * 1.3f, 0)); q = rz(q, cy_(0.25f) * 0.05f); float band = q.y + q.z * 0.10f; int m = band > 1.6f || (band < -3.2f && band > -6.6f) ? YELLOW : INK;
  float d = egg(q, 11.4f, 10.6f, 9.8f) - 0.35f * fabsf(sinf(band * 0.92f)); PUT(d, m); PUT(egg(sub(q, V(0, -10.2f, 0)), 1.6f, 2.4f, 1.6f), INK);
  for (int s = -1; s <= 1; s += 2) {
    float f = sinf(T * TAU * 2) * 0.42f; v3 w = sub(q, V(s * 8.2f, 6.6f, -3.5f)); w = rz(w, s * (0.75f + f)); PUT(egg(sub(w, V(0, 7.6f, 0)), 4.8f, 8.4f, 1.0f), WINGS); v3 w2 = sub(q, V(s * 9.4f, 1.6f, -3.8f)); w2 = rz(w2, s * (1.45f + f)); PUT(egg(sub(w2, V(0, 5, 0)), 3.4f, 5.6f, 0.9f), WINGS);
    PUT(pill(q, V(s * 3.2f, 9.4f, 3), V(s * 5.8f, 16.6f, 4), 0.6f, 0.6f), INK); PUT(sphere(sub(q, V(s * 5.8f, 17, 4)), 1.5f), INK);
    eye(q, s * 4.4f, 4.4f, 8.4f, 2.1f, 0); PUT(egg(sub(q, V(s * 7.2f, 1.6f, 7.0f)), 2.1f, 1.4f, 1.0f), ROSE); PUT(pill(q, V(s * 5, -7.4f, 5), V(s * (4.6f - A), -11.4f + A * 1.5f, 7), 1.3f, 1.3f), INK);
  }
  PUT(bow(q, V(-2, 2.4f, 9.6f), V(2, 2.4f, 9.6f), V(0, 0.2f, 10.2f), 0.4f), INK);
  if (A > 0) button(sub(q, V(0, -14 - A * 0.6f, 7.4f)), 4.4f, BUTTON[2]);
}
static void turtle(v3 p) { /* a pond slider who lives in a thimble. K: how worn, 0 to 2. A: ducking */
  float rock = cy_(0) * 0.02f; v3 q = rz(p, rock + (K == 2 ? 0.07f : 0)); v3 t = sub(q, V(0, 15.5f, -2)); float y = t.y, R = mixf(14.2f, 10.8f, sat((y + 11) / 25)), rr = sqrtf(t.x * t.x + t.z * t.z), an = atan2f(t.z, t.x);
  float d = smax(rr - R, fabsf(y) - 13.6f, 5.0f) * 0.86f; /* dimples in rows, like the real thing */
  if (d < 2 && y > -7) { float ro = 3.05f, i = floorf(y / ro), n = 17, a = (an / TAU + (((int)i & 1) ? 0.5f / n : 0)) * n, u = (a - roundf(a)) * TAU * R / n, v = y - (i + 0.5f) * ro; if (y > 11.8f) { float g = 3.0f; u = t.x - roundf(t.x / g) * g; v = t.z - roundf(t.z / g) * g; } d += 0.62f * (1 - smooth(0.35f, 1.25f, sqrtf(u * u + v * v))); }
  if (K > 0) d = smax(d, -sphere(sub(t, V(9.5f, 6, 11)), 7.2f), 2.5f); if (K > 1) d = smax(d, -sphere(sub(t, V(-12, 0, 9)), 6.6f), 2.5f);
  PUT(d, SILVER); PUT(ring(sub(t, V(0, -12.8f, 0)), 14.4f, 1.25f), STEEL); PUT(ring(sub(t, V(0, -8.4f, 0)), 13.9f, 0.6f), STEEL);
  for (int s = -1; s <= 1; s += 2) { PUT(egg(sub(q, V(s * 10.5f, 2.2f, 9)), 4.2f, 2.6f, 4.8f), GREEN); }
  v3 h = sub(q, V(0, 9.6f - A * 3, 14.8f - A * 6 + cy_(0.2f) * 0.4f)); h = mul(h, 1 / 1.16f); PUT(egg(h, 7.4f, 6.4f, 6.2f), GREEN); MELT(egg(sub(h, V(0, -2.2f, 2.6f)), 5.8f, 3.2f, 4.0f), GREEN, 1.5f);
  for (int s = -1; s <= 1; s += 2) { PUT(egg(rz(sub(h, V(s * 6.2f, 0.4f, 1.0f)), s * 0.35f), 1.6f, 2.8f, 3.4f), STRIPE); eye(h, s * 3.5f, 1.9f, 5.3f, 2.0f, A > 0.5f); PUT(stitch(h, V(s * 1.7f, 5.2f - K * 0.2f, 5.0f), V(s * 5.2f, 6.2f - K * 1.0f, 4.0f), 0.5f), GREEND); }
  PUT(bow(h, V(-3, -2.6f, 6.4f), V(3, -2.6f, 6.4f), V(0, -2.6f + (K == 2 ? 2 : -1.6f), 7.2f), 0.36f), INK);
}
static void possum(v3 p) { /* plays dead, then jumps up. K 0: lying down (T breathes, B peeks). K 1: BOO */
  if (K == 0) {
    float br = cy_(0) * 0.4f; v3 q = p; PUT(egg(sub(q, V(2, 6.4f, -1)), 12.6f, 6.4f + br, 8.6f), GREY); PUT(egg(sub(q, V(2.6f, 8.6f + br, 0.8f)), 9.4f, 4.8f, 6.4f), CREAM);
    for (int i = 0; i < 4; i++) { float x = -4.5f + (i % 2) * 11, z = i < 2 ? 3.6f : -4.4f; PUT(pill(q, V(x, 9.4f, z), V(x + (i % 2 ? 1.6f : -1.0f), 15.2f + br, z + 0.8f), 1.7f, 1.4f), GREYD); PUT(sphere(sub(q, V(x + (i % 2 ? 1.6f : -1.0f), 16.4f + br, z + 0.9f)), 1.9f), PINK); }
    PUT(bow(q, V(13, 5, -2), V(17, 13, 2), V(24, 2, 2), 1.15f), PINK);
    v3 h = sub(q, V(-12.6f, 6.6f, 4.4f)); h = rz(h, 0.35f); PUT(egg(h, 7.4f, 6.4f, 6.2f), WHITE); PUT(pill(h, V(-1.4f, -1, 3), V(-4.4f, -3.2f, 8.6f), 3.6f, 1.6f), WHITE); PUT(sphere(sub(h, V(-4.8f, -3.4f, 10.2f)), 1.35f), NOSE);
    for (int s = -1; s <= 1; s += 2) PUT(egg(sub(h, V(s * 5.2f, 5.6f, -1.4f)), 2.7f, 2.9f, 1.3f), INK);
    for (int s = -1; s <= 1; s += 2) { v3 e = V(s * 3.2f - 0.6f, 1.5f, 5.6f); if (s > 0 && B > 0.5f) { eye(h, e.x, e.y, e.z, 1.9f, 0); continue; } PUT(stitch(h, V(e.x - 1.4f, e.y - 1.4f, e.z), V(e.x + 1.4f, e.y + 1.4f, e.z - 0.2f), 0.46f), INK); PUT(stitch(h, V(e.x - 1.4f, e.y + 1.4f, e.z), V(e.x + 1.4f, e.y - 1.4f, e.z), 0.46f), INK); }
    PUT(egg(rz(sub(h, V(-1.4f, -5.2f, 6.4f)), 0.4f), 1.5f, 2.9f, 1.0f), TONGUE); return;
  }
  float u = A; v3 q = p; PUT(egg(sub(q, V(0, 12 + u * 3, 0)), 9.6f, 10.6f + u * 1.6f, 7.8f), GREY); PUT(egg(sub(q, V(0, 11 + u * 3, 2.6f)), 6.6f, 8.0f, 6.2f), CREAM);
  for (int s = -1; s <= 1; s += 2) { PUT(pill(q, V(s * 8, 16 + u * 3, 1), V(s * (13.5f + u), 25 + u * 5, 4), 2.2f, 1.9f), GREYD); PUT(sphere(sub(q, V(s * (13.8f + u), 26.8f + u * 5, 4.4f)), 2.5f), PINK); PUT(pill(q, V(s * 5, 5 + u * 3, 1), V(s * 6, 1.6f + u * 2.6f, 4), 2.6f, 2.2f), GREYD); }
  PUT(bow(q, V(6, 5 + u * 3, -4), V(17, 14 + u * 5, -2), V(20, 1, -4), 1.2f), PINK);
  v3 h = sub(q, V(0, 26 + u * 4, 2)); PUT(egg(h, 9.0f, 7.8f, 7.2f), WHITE); PUT(pill(h, V(0, -1.4f, 4), V(0, -2.4f, 9.4f), 4.0f, 1.9f), WHITE); PUT(sphere(sub(h, V(0, -1.9f, 11.4f)), 1.6f), NOSE); PUT(egg(sub(h, V(0, -6.2f, 5.6f)), 3.6f, 1.6f + u * 1.6f, 2.6f), HOLE); PUT(egg(sub(h, V(0, -7.4f, 7.0f)), 1.8f, 1.2f, 1.6f), TONGUE);
  for (int s = -1; s <= 1; s += 2) { PUT(egg(rz(sub(h, V(s * 7.4f, 7.2f, -1.6f)), s * 0.3f), 3.2f, 3.6f, 1.4f), INK); PUT(egg(sub(h, V(s * 4.0f, 2.1f, 5.4f)), 3.1f, 3.3f, 1.9f), WHITE); eye(h, s * 3.9f, 2.0f, 6.9f, 1.55f, 0); }
}
static void ollie(v3 p) { /* the screech owl. A: how hard he hoots */
  float br = cy_(0) * 0.35f; v3 q = p; float st = 1 + A * 0.10f; q.y /= st;
  float x = q.x, y = q.y; PUT(egg(sub(q, V(0, 14, 0)), 11.6f - A * 0.6f, 14.2f + br, 10.0f), AMBER); { v3 b = sub(q, V(0, 10.4f, 3.2f)); float d = egg(b, 8.2f, 9.4f, 7.4f); PUT(d, CREAM); if (d < 1.4f) for (int i = 0; i < 3; i++) for (int j = -1; j <= 1; j++) { float cx = j * 4.6f + ((i & 1) ? 2.3f : 0), cyy = 6.0f + i * 4.0f, zz = 3.2f + 7.4f * sqrtf(fmaxf(0, 1 - (cx / 8.2f) * (cx / 8.2f) - ((cyy - 10.4f) / 9.4f) * ((cyy - 10.4f) / 9.4f))); if (fabsf(cx) > 6.4f) continue; PUT(stitch(q, V(cx - 1.2f, cyy + 0.9f, zz), V(cx, cyy - 0.5f, zz + 0.2f), 0.36f), AMBERD); PUT(stitch(q, V(cx + 1.2f, cyy + 0.9f, zz), V(cx, cyy - 0.5f, zz + 0.2f), 0.36f), AMBERD); } } (void)x; (void)y;
  for (int s = -1; s <= 1; s += 2) {
    v3 w = sub(q, V(s * 10.2f, 15, 0.6f)); w = rz(w, s * (0.12f + A * 0.75f)); PUT(egg(sub(w, V(s * 0.6f, -4.6f, 0)), 2.8f, 8.6f, 5.4f), AMBERD); v3 e = rz(sub(q, V(s * 7.2f, 27, -0.4f)), s * 0.42f); PUT(egg(e, 2.5f, 5.0f, 2.0f), AMBER);
    PUT(egg(sub(q, V(s * 5.0f, 20.4f, 7.0f)), 5.4f, 5.6f, 3.2f), WHITE); if (A > 0.6f) { PUT(bow(q, V(s * 5.0f - 2.6f, 20.0f, 10.4f), V(s * 5.0f + 2.6f, 20.0f, 10.4f), V(s * 5.0f, 23.4f, 10.8f), 0.6f), INK); } else { button(sub(q, V(s * 5.0f, 20.4f, 9.9f)), 3.7f, GOLD); eye(q, s * 4.8f, 20.4f, 10.4f, 2.0f, 0); }
    for (int i = -1; i <= 1; i++) PUT(pill(q, V(s * 4.6f + i * 1.7f, 0.9f, 5.6f), V(s * 4.6f + i * 2.1f, 0.9f, 8.2f), 1.0f, 0.8f), YELLOW);
  }
  if (A > 0.05f) { PUT(egg(sub(q, V(0, 15.6f - A, 9.4f)), 2.2f + A * 0.6f, 1.4f + A * 2.4f, 1.6f), HOLE); } PUT(egg(sub(q, V(0, 17.6f + A * 0.8f, 10.6f)), 1.7f, 2.3f - A * 0.7f, 1.8f), YELLOW);
}
static void dilly(v3 p) { /* our armadillo, as a puppet. A: jumping (arms up), B: squashed flat, K 1: happy eyes */
  float br = cy_(0) * 0.35f; v3 q = p; q.y /= 1 + A * 0.10f - B * 0.24f; q.x /= 1 + B * 0.14f;
  { v3 b = sub(q, V(0, 14, -3.4f)); float d = egg(b, 15.4f, 15.6f + br, 9.6f), a = atan2f(b.y + 5, fabsf(b.x) + 0.01f); d -= 1.1f * powf(fabsf(sinf(a * 6.6f)), 0.6f); PUT(d * 0.85f, sinf(a * 6.6f) > 0 ? TAND : TAN); }
  PUT(egg(sub(q, V(0, 10.4f, 2.6f)), 8.6f, 9.8f, 7.0f), CREAM);
  for (int s = -1; s <= 1; s += 2) { PUT(egg(sub(q, V(s * 6, 2, 6.4f)), 3.6f, 2.3f, 5.0f), TAN); PUT(pill(q, V(s * 7.6f, 14, 4), mix3(V(s * 9.6f, 8.6f, 8), V(s * 13.4f, 23, 4), fmaxf(A, K ? 0.5f + 0.5f * cy_(s * 0.25f) : 0)), 2.1f, 2.3f), TAN); }
  { v3 r = sub(q, V(0, 17.4f, 2.4f)); r = rx(r, -0.12f); float d = ring(r, 7.0f, 1.9f), an = atan2f(r.z, r.x) * 16; if (d < 1) PUT(d, sinf(an) > 0.72f ? INK : TAPE); PUT(d + 0.02f, TAPE); v3 e = rz(sub(q, V(3.6f, 12.8f, 9.2f)), 0.16f); PUT(box(e, 1.9f, 4.8f, 0.5f, 0.4f), fmodf(e.y + 20, 2.2f) < 0.6f && e.x > 0 ? INK : TAPE); }
  v3 h = sub(q, V(0, 25.4f, 3.4f)); PUT(egg(h, 8.4f, 7.6f, 7.4f), TAN); MELT(pill(h, V(0, -0.8f, 4.4f), V(0, -4.0f, 11.0f), 4.6f, 2.5f), TAN, 2.0f); PUT(egg(sub(h, V(0, -3.7f, 13.2f)), 1.9f, 1.5f, 1.3f), NOSE); PUT(egg(rx(sub(h, V(0, 5.0f, 0.6f)), 0.35f), 6.6f, 3.6f, 5.8f), TAND);
  for (int s = -1; s <= 1; s += 2) { v3 e = rz(sub(h, V(s * 4.9f, 6.0f, -1.2f)), s * (0.20f - A * 0.1f)); PUT(egg(sub(e, V(0, 5.6f, 0)), 2.9f, 6.8f, 1.8f), TAN); PUT(egg(sub(e, V(0, 5.4f, 1.0f)), 1.7f, 5.2f, 1.4f), PINK); eye(h, s * 4.6f, 1.6f, 6.4f, A > 0.5f ? 2.5f : 2.0f, K == 1); PUT(egg(sub(h, V(s * 5.6f, -1.9f, 5.8f)), 1.8f, 1.2f, 1.0f), ROSE); }
}

/* ---------- the tangles ---------- */
static void googly(v3 p, float x, float y, float z, float r, float lx, float ly, float lid, int yarnc) {
  v3 e = sub(p, V(x, y, z)); PUT(egg(e, r, r * 1.08f, r * 0.62f), WHITE); PUT(egg(sub(e, V(lx * r * 0.34f, ly * r * 0.34f, r * 0.46f)), r * 0.46f, r * 0.50f, r * 0.30f), BLACK);
  if (lid > 0) { v3 q = sub(e, V(0, r * (1.05f - lid * 1.05f), 0)); float d = fmaxf(egg(e, r * 1.14f, r * 1.22f, r * 0.86f), -q.y); PUTUV(d, yarnc, e.y * 7 + e.x * 1.5f, 1); }
}
static void walker(v3 p, float R, int c, float lid, float ouch) { /* the body that all small tangles share */
  float st = cy_(0) * (1 - ouch), up = fabsf(st) * 1.5f; float sq = ouch * 0.14f; v3 q = V(p.x, p.y - up, p.z); q.y /= 1 - sq; q.x /= 1 + sq * 0.8f; v3 o = sub(q, V(0, R + 3.2f, 0)); v3 b = rz(o, st * 0.13f); int cc[1] = {c}; yarn(b, R, R * 0.115f, 22, cc, 1);
  for (int s = -1; s <= 1; s += 2) {
    float g = fmaxf(0, st * s) * 3.0f; v3 f = sub(p, V(s * R * 0.44f, 3.0f + g, R * 0.42f)); v3 fr = V(f.x, f.z, f.y); PUTUV(ring(rx(fr, 0.5f), 2.9f, 1.15f), c, atan2f(f.y, f.x) * 9, 1);
    float sw = st * s * 0.5f; PUTUV(strand(b, V(s * R * 0.88f, 1.5f, 1.5f), V(s * (R + 6.2f), -4.5f + sw * 5 + ouch * 12, 5.5f), V(s * (R + 6.6f), 5 + sw * 3 + ouch * 5, 2), 1.15f), c, b.y * 5 + b.x * 3, 1); v3 hnd = sub(b, V(s * (R + 6.2f), -5.6f + sw * 5 + ouch * 12, 5.6f)); PUTUV(ring(V(hnd.x, hnd.z, hnd.y), 1.8f, 0.95f), c, atan2f(hnd.y, hnd.x) * 7, 1);
  }
  float ez = R * 0.99f; if (ouch > 0.5f) { for (int s = -1; s <= 1; s += 2) { v3 a = V(s * R * 0.38f - 2.8f, R * 0.36f + 2.2f, ez + 0.6f), m = V(s * R * 0.38f + 2.6f, R * 0.36f, ez + 1.4f), z = V(s * R * 0.38f - 2.8f, R * 0.36f - 2.2f, ez + 0.6f); if (s > 0) { a.x = s * R * 0.38f + 2.8f; m.x = s * R * 0.38f - 2.6f; z.x = a.x; } PUT(stitch(b, a, m, 0.95f), INK); PUT(stitch(b, m, z, 0.95f), INK); } }
  else { float ly = lid > 0 ? 0.1f : -0.55f; googly(b, -R * 0.38f, R * 0.33f, ez * 0.96f, R * 0.42f, 0.30f, ly, lid, c); googly(b, R * 0.40f, R * 0.40f, ez * 0.94f, R * 0.33f, -0.30f, ly, lid, c); }
  PUT(egg(rz(sub(b, V(0, -R * 0.36f, R * 1.02f)), 0.06f), R * (0.38f + ouch * 0.05f), R * (lid > 0 ? 0.07f : 0.17f + ouch * 0.10f), R * 0.13f), HOLE); if (lid <= 0) { PUT(box(sub(b, V(-R * 0.15f, -R * 0.24f, R * 1.13f)), 1.1f, 1.3f, 0.5f, 0.35f), WHITE); PUT(box(sub(b, V(R * 0.12f, -R * 0.25f, R * 1.13f)), 0.9f, 1.05f, 0.5f, 0.35f), WHITE); }
}
static float LID, OUCH;
static void tangle(v3 p) { walker(p, 12.0f, YARNS[0], LID, OUCH); PUTUV(strand(p, V(2, 26, 0), V(7, 31, 2), V(1, 33, 0), 0.9f), YARNS[0], p.y * 5, 1); }
static void slip(v3 p) { /* small, quick, with a bow on top */
  walker(p, 9.6f, YARNS[1], LID, OUCH); v3 b = sub(p, V(cy_(0) * -1.4f, 24.5f + fabsf(cy_(0)) * 1.5f, 1)); for (int s = -1; s <= 1; s += 2) { v3 q = rz(sub(b, V(s * 5.2f, 1.2f, 0)), s * 0.5f); PUTUV(ring(V(q.x * 0.78f, q.z, q.y * 1.25f), 3.6f, 1.25f) * 0.8f, YARNS[1], atan2f(q.y, q.x) * 9, 1.08f); PUTUV(strand(b, V(s, -0.5f, 1), V(s * 6, -6.5f, 5), V(s * 6, -1, 3), 1.05f), YARNS[1], b.y * 5, 1.08f); } PUTUV(sphere(b, 2.3f), YARNS[1], b.y * 4, 1.1f);
}
static int DRESS; /* 2: hat and scarf, 1: scarf only */
static void bundle(v3 p) { /* wrapped up warm */
  walker(p, 12.0f, YARNS[2], LID, OUCH); float up = fabsf(cy_(0)) * 1.5f * (1 - OUCH); v3 b = sub(V(p.x, p.y - up, p.z), V(0, 15.2f, 0)); b = rz(b, cy_(0) * 0.13f);
  if (DRESS > 0) { v3 s = sub(b, V(0, -6.4f, 0)); s = rx(s, -0.18f); float an = atan2f(s.z, s.x), d = ring(s, 11.6f, 2.7f); if (d < 1.6f) d -= 0.32f * fabsf(sinf(an * 22 + s.y * 1.6f)); PUTUV(d * 0.85f, sinf(an * 5.5f) > 0 ? KNITB : KNITA, 0, 0.78f + 0.3f * fabsf(sinf(an * 22 + s.y * 1.6f))); v3 e = rz(sub(b, V(6.6f, -11.4f, 9.6f)), 0.2f); float g = 0.75f + 0.3f * fabsf(sinf(e.y * 2.4f)); PUTUV(box(e, 2.7f, 5.4f, 1.2f, 1.0f), fmodf(e.y + 22, 4.4f) < 2.2f ? KNITB : KNITA, 0, g); }
  if (DRESS > 1) { v3 h = sub(b, V(-1.6f, 7.0f, 0.4f)); h = rz(h, 0.14f); float an = atan2f(h.z, h.x), d = fmaxf(egg(h, 13.2f, 11.8f, 13.0f), -h.y), rib = fabsf(sinf(an * 15)); PUTUV((d - 0.3f * rib) * 0.85f, fmodf(h.y + 20, 5.6f) < 2.8f ? KNITB : KNITA, 0, 0.72f + 0.36f * rib); PUTUV((ring(sub(h, V(0, 0.8f, 0)), 12.6f, 1.9f) - 0.25f * rib) * 0.85f, KNITA, 0, 0.72f + 0.36f * rib); PUT(sphere(sub(h, V(0, 13.2f, 0)), 3.6f), CREAM); }
}
static void snag(v3 p) { /* carries a crochet hook and vaults with it. A: how far over the jump */
  walker(p, 11.0f, YARNS[3], LID, OUCH); float up = fabsf(cy_(0)) * 1.5f; v3 h = V(p.x, p.y - up, p.z); v3 a = mix3(V(-19, 8, 7), V(-10, 2, 8), A), b = mix3(V(17, 33, 5), V(-4, 41, 6), A); PUT(pill(h, a, b, 1.25f, 1.15f), STEEL);
  v3 dir = norm(sub(b, a)), side = norm(cross(dir, V(0, 0, 1))); PUT(pill(h, b, add(add(b, mul(dir, 1.6f)), mul(side, -2.8f)), 1.3f, 1.2f), STEEL); PUT(pill(h, add(add(b, mul(dir, 1.6f)), mul(side, -2.8f)), add(add(b, mul(dir, -2.0f)), mul(side, -3.4f)), 1.2f, 0.7f), STEEL); PUT(pill(h, a, add(a, mul(dir, 13)), 1.9f, 1.7f), BUTTON[1]);
}
/* ---------- the boss ---------- */
static void snarl(v3 p) { /* T: breathing. LID: sleepy or tired. OUCH. A: mouth. B: arms up are drawn by the game */
  float br = cy_(0) * 0.8f; v3 q = p; float sq = OUCH * 0.10f; q.y /= 1 - sq + br * 0.012f; q.x /= 1 + sq; v3 b = rz(sub(q, V(0, 41, 0)), cy_(0.25f) * 0.03f); int cc[5] = {YARNS[2], YARNS[0], YARNS[2], YARNS[1], YARNS[3]}; yarn(V(b.x, b.y * 1.06f, b.z), 38, 2.5f, 40, cc, 5);
  for (int s = -1; s <= 1; s += 2) { v3 n0 = V(s * 9, 22, -4), n1 = V(s * 31, 62, 0); PUT(pill(b, n0, n1, 1.7f, 2.0f), NEEDLE); PUT(sphere(sub(b, n1), 4.6f), BUTTON[s < 0 ? 0 : 2]); }
  float ez = 35; for (int s = -1; s <= 1; s += 2) {
    float R = s < 0 ? 11.5f : 9.0f; v3 e = sub(b, V(s * 14, 11 + (s > 0 ? 1.5f : 0), ez - (s > 0 ? 1 : 0))); PUT(egg(sub(e, V(0, 0, -1)), R * 1.16f, R * 1.16f, R * 0.5f), CREAM);
    if (OUCH > 0.5f) { PUT(stitch(e, V(-R * 0.6f, -R * 0.6f, R * 0.6f), V(R * 0.6f, R * 0.6f, R * 0.6f), 1.5f), INK); PUT(stitch(e, V(-R * 0.6f, R * 0.6f, R * 0.6f), V(R * 0.6f, -R * 0.6f, R * 0.6f), 1.5f), INK); }
    else { button(sub(e, V(0, 0, R * 0.42f)), R * 0.86f, BUTTON[s < 0 ? 1 : 0]); PUT(stitch(e, V(-R * 0.26f, -R * 0.26f, R * 0.66f), V(R * 0.26f, R * 0.26f, R * 0.66f), 0.9f), INK); PUT(stitch(e, V(-R * 0.26f, R * 0.26f, R * 0.66f), V(R * 0.26f, -R * 0.26f, R * 0.66f), 0.9f), INK); }
    if (LID > 0) { float d = fmaxf(egg(sub(e, V(0, 0, -1)), R * 1.32f, R * 1.32f, R * 0.95f), -(e.y - R * (1.1f - LID * 1.1f))); PUTUV(d, YARNS[2], e.y * 4 + e.x, 1); }
    PUTUV(strand(b, V(s * 25, 27 - LID * 5, ez - 6), V(s * 5, 20.5f - LID * 3 + OUCH * 6, ez + 2), V(s * 15, 25 - LID * 5 + OUCH * 5, ez + 3), 2.3f), YARNS[1], b.x * 2.6f, 1.05f);
  }
  float mo = 0.35f + A * 0.65f; PUT(egg(sub(b, V(0, -13, 38)), 18, 9 * mo + 1.5f, 5), HOLE); for (int i = 0; i < 5; i++) { float x = -12 + i * 6; PUTUV(strand(b, V(x, -12 + 8.5f * mo, 42), V(x + 1.5f, -12 + 8.5f * mo - 5 - (i & 1) * 2.5f, 43.5f), V(x - 1.5f, -14 + 8.5f * mo, 44), 1.3f), cc[i], b.y * 5, 1); }
  for (int s = -1; s <= 1; s += 2) { v3 f = sub(p, V(s * 17, 5.5f, 17)); v3 fr = V(f.x, f.z, f.y * 1.3f); PUTUV(ring(rx(fr, 0.4f), 8, 3.2f) * 0.8f, YARNS[s < 0 ? 0 : 3], atan2f(f.y, f.x) * 11, 1); }
}

/* ---------- things ---------- */
static float SPIN; static void coin(v3 p) { v3 q = ry(sub(p, V(0, 6.5f, 0)), SPIN); button(q, 5.6f, BUTTON[K]); }
static void star(v3 p) { v3 q = ry(sub(p, V(0, 7, 0)), SPIN); float a = atan2f(q.y, q.x) - PI / 2, r = sqrtf(q.x * q.x + q.y * q.y), k = fabsf(fmodf(a + TAU * 2 + TAU / 10, TAU / 5) - TAU / 10), R = 6.8f * cosf(PI / 5) / cosf(k - PI / 5 + 0.0f) * 0.62f + (1 - k / (PI / 5)) * 2.3f; float d = smax((r - R) * 0.6f, fabsf(q.z) - 1.5f, 1.2f); for (int i = 0; i < 2; i++) d = fmaxf(d, -(len(V(q.x - (i ? 1.3f : -1.3f), q.y, 0)) - 0.62f)); PUT(d, GOLD); }
static void heart(v3 p) { v3 q = sub(p, V(0, 6, 0)); q.x = fabsf(q.x); float d = pill(q, V(0, -4.0f, 0), V(2.7f, 1.6f, 0), 0.8f, 3.3f); PUT(smax(d, fabsf(q.z) - 1.9f, 1.4f), HEARTC); }
/** A strand along a path, with its twist. `f` gives the point at k (0 to 1). */
static void trail(v3 p, v3 (*f)(float), int n, float r, int c, float upto) { v3 last = f(0); float gone = 0; for (int i = 1; i <= n; i++) { float k = (float)i / n * upto; v3 q = f(k), ba = sub(q, last), pa = sub(p, last); float l = len(ba), h = sat(dot(pa, ba) / fmaxf(1e-6f, l * l)), d = len(sub(pa, mul(ba, h))) - r * mixf(1, 0.72f, k); PUTUV(d, c, (gone + h * l) * 2.1f + (p.y + p.z) * 1.4f, 1.05f); gone += l; last = q; } }
static v3 unroll(float k) { /* stands up like a ball at first, then lies down flat in loose loops */ float lie = smooth(0.2f, 0.95f, A), a = k * TAU * 2.6f + A * 2.2f, r = 2.5f + (3 + 17 * sqrtf(A)) * powf(k, 0.8f) * (1 + 0.10f * lie * sinf(k * 23)), up = r * sinf(a) * 0.86f; return V(r * cosf(a), 1.4f + (13 * (1 - 0.35f * k) + up) * (1 - lie) + lie * 1.1f * fabsf(sinf(k * 17)), 2 + r * sinf(a) * 1.25f * lie); }
static void curl(v3 p) { /* a tangle comes undone. A: how far. I: which yarn */
  int c = YARNS[I]; trail(p, unroll, 46, 1.35f, c, 1); if (A < 0.7f) { int cc[1] = {c}; yarn(sub(p, V(0, 14 * (1 - A * 0.7f) + 1, 0)), 10.5f * (1 - A * 1.25f) + 0.6f, 1.2f, 20, cc, 1); }
  for (int s = -1; s <= 1; s += 2) { float t = A; v3 e = sub(p, V(s * (4.5f + 13 * t), 17 + 26 * t - 39 * t * t + (s > 0 ? 2 * (1 - t) : 0), 9 + 8 * t)); e = rz(e, s * t * 3); PUT(egg(e, 4.0f, 4.2f, 2.3f), WHITE); PUT(egg(sub(e, V(1.0f, -0.8f, 1.7f)), 1.8f, 2.0f, 1.1f), BLACK); }
}
static void zipper(v3 p) { /* the slider at the foot of a strip. T: its tab swings. K 1: running */
  PUT(smax(box(sub(p, V(0, 0.6f, 0)), 3.9f, 4.4f, 1.7f, 1.2f), -box(sub(p, V(0, -3.4f, 0)), 1.0f, 2.2f, 4, 0.4f), 0.5f), SILVER); PUT(bow(p, V(0, 3.6f, 1.4f), V(0, -2.2f, 1.4f), V(0, 0.8f, 5.6f), 0.95f), STEEL);
  v3 q = sub(p, V(0, -0.6f, 3.6f)); q = rz(q, (K ? PI : 0) + 0.34f * cy_(0)); PUT(ring(V(q.x, q.z, q.y + 1.6f), 1.7f, 0.6f), STEEL); v3 t = sub(q, V(0, -8.2f, 0.4f)); float d = box(t, 2.5f - 0.10f * t.y, 5.0f, 0.9f, 0.8f); d = fmaxf(d, -(len(V(t.x, t.y - 3.2f, 0)) - 0.95f)); PUT(d, RED); PUT(ring(V(t.x, t.z - 0.9f, (t.y + 1.2f) * 0.62f), 1.35f, 0.24f), CREAM);
}
static void teeth(v3 p) { /* a piece of closed zipper, twelve units long. It repeats up and down */
  float y = p.y - floorf(p.y / 12) * 12; PUT(box(V(p.x, 0, p.z + 1.2f), 6.4f, 9, 0.6f, 0.3f), RED); for (int s = -1; s <= 1; s += 2) PUT(sphere(V(p.x - s * 5.2f, fmodf(y + 0.9f, 2.4f) - 1.2f, p.z + 0.7f), 0.42f), CREAM);
  float k = y / 1.5f, i = floorf(k), v = (k - i - 0.5f) * 1.5f; int s = ((int)i & 1) ? 1 : -1; PUT(box(V(p.x - s * 0.9f, v, p.z), 2.0f, 0.56f, 1.2f, 0.4f), SILVER);
}
static void lasso(v3 p) { /* a loop of yarn from the Big Snarl. K: knots left. T: it tugs */
  float tug = cy_(0) * 0.5f; v3 q = rx(sub(p, V(0, 13 + tug, 0)), 0.10f); float an = atan2f(q.z, q.x); PUTUV(ring(q, 14.2f - 0.3f * tug, 1.25f), YARNS[2], an * 30, 1.08f); PUTUV(ring(sub(q, V(0, 2.4f, 0)), 13.8f, 1.15f), YARNS[1], an * 30 + 2, 1.05f);
  PUTUV(strand(p, V(3, 16 + tug, -14), V(0, 27, -14), V(-2, 22, -14), 1.25f), YARNS[2], p.y * 2.4f, 1.05f); PUTUV(sphere(sub(p, V(0, 27, -14)), 2.3f), YARNS[1], p.y * 3 + p.x * 2, 1.1f);
  for (int i = 0; i < K; i++) { float a = PI / 2 + (i - (K - 1) * 0.5f) * 0.66f; v3 k = sub(q, V(14.4f * cosf(a), 1.2f, 14.4f * sinf(a))); PUTUV(sphere(k, 2.7f), YARNS[1], k.y * 3 + k.x * 2, 1.12f); for (int s = -1; s <= 1; s += 2) PUTUV(strand(k, V(s, 0, 1), V(s * 4.4f, -3.6f, 1.4f), V(s * 4, 3.4f, 2), 0.85f), YARNS[1], k.y * 4, 1.1f); }
}
static void cord(v3 p) { /* a piece of the yarn that the loop hangs from, ten units long */ PUTUV(pill(p, V(0, -5.6f, 0), V(0, 5.6f, 0), 1.25f, 1.25f), YARNS[2], p.y * 2.4f + p.x * 1.2f, 1.05f); }
static void hand(v3 p) { /* shows where to tap: a mitten with a thimble. Its fingertip is at 0,0 */
  v3 t = V(p.x, -p.y - 5.2f, p.z); float R = mixf(3.4f, 4.3f, sat((t.y + 5) / 10)), rr = sqrtf(t.x * t.x + t.z * t.z), d = smax(rr - R, fabsf(t.y) - 5.2f, 2.2f) * 0.9f; if (d < 1.5f) { float ro = 1.9f, i = floorf(t.y / ro), a = (atan2f(t.z, t.x) / TAU + (((int)i & 1) ? 0.05f : 0)) * 10, u = (a - roundf(a)) * TAU * R / 10, v = t.y - (i + 0.5f) * ro; d += 0.34f * (1 - smooth(0.2f, 0.8f, sqrtf(u * u + v * v))); } PUT(d, SILVER); PUT(ring(sub(t, V(0, 4.9f, 0)), 4.3f, 0.6f), STEEL);
  PUT(pill(p, V(0, -9, 0), V(0.6f, -17, 0), 3.5f, 3.8f), CREAM); PUT(egg(sub(p, V(2.6f, -22, 0)), 7.4f, 7.6f, 4.6f), CREAM); PUT(pill(p, V(-2.6f, -23, 1), V(-7.4f, -17.4f, 1.6f), 3.3f, 2.8f), CREAM); for (int i = 0; i < 3; i++) PUT(pill(p, V(4.2f + i * 2.5f, -16.4f - i * 1.2f, 1.6f), V(4.2f + i * 2.2f, -21.6f - i * 0.6f, 3.2f), 2.2f, 2.0f), CREAM);
  { v3 c = sub(p, V(2.6f, -30.6f, 0)); float w = 0.75f + 0.3f * fabsf(sinf(c.x * 2.2f)); PUTUV(box(c, 7.0f, 3.2f, 4.6f, 1.6f) - 0.2f * fabsf(sinf(c.x * 2.2f)), fabsf(c.y) < 1.1f ? KNITA : KNITB, 0, w); }
}
static void needle(v3 p) { /* stands on its point at 0,0 and leans */ PUT(pill(p, V(0, 0, 0), V(5.5f, 17, 0), 0.22f, 0.85f), SILVER); PUT(fmaxf(pill(p, V(5.5f, 17, 0), V(6.4f, 19.6f, 0), 1.05f, 0.8f), -(len(V((p.x - 6) * 1.5f, p.y - 18.4f, 0)) - 0.5f)), SILVER); PUTUV(strand(p, V(6, 18.4f, 0.5f), V(15, 5, 0), V(16, 24, 2), 0.42f), RED, p.x * 4, 1); }
static void pin(v3 p) { /* marks how far the evening has come */ PUT(pill(p, V(0, 0, 0), V(0, 7, 0), 0.25f, 0.5f), STEEL); PUT(sphere(sub(p, V(0, 9.4f, 0)), 3.1f), BUTTON[K]); }
static void tuft(v3 p) { /* a puff of loose wool. A: how far it has flown */ float r = 2.5f + 9 * A, z = 2.6f * (1 - A * 0.75f) + 0.15f; for (int i = 0; i < 7; i++) { float a = i * TAU / 7 + 0.3f * (i & 1); v3 q = sub(p, V(cosf(a) * r, sinf(a) * r, 0)); PUT(egg(q, z * 1.15f, z * 0.9f, z), i & 1 ? CREAM : WHITE); } if (A < 0.35f) PUT(sphere(p, 4.4f * (1 - A * 2)), WHITE); }
static void cagef(v3 p) { /* knotted out of yarn. K 1: undone */
  v3 q = sub(p, V(0, 13, 0)); int cc[2] = {YARNS[4], YARNS[5]}; float l = len(q); if (K == 0 || q.y < -4) { for (int i = 0; i < 7; i++) { v3 r = ry(q, i * PI / 7); float d = fabsf(sqrtf(r.x * r.x + r.y * r.y) - 11.4f); d = sqrtf(d * d + r.z * r.z) - 0.85f; if (K && q.y > -5) d = 9; PUTUV(d, cc[i & 1], atan2f(r.y, r.x) * 12, 1); } for (int i = -1; i <= 1; i++) { float y = i * 5.6f, R = sqrtf(11.4f * 11.4f - y * y); if (K && i > -1) continue; PUTUV(ring(sub(q, V(0, y, 0)), R, 0.85f), cc[0], atan2f(q.z, q.x) * 14, 1); } } (void)l;
  if (K == 0) PUTUV(strand(q, V(0, 11, 0), V(0, 19, 0), V(3, 15, 0), 0.9f), cc[1], q.y * 5, 1);
}

/* ---------- the list of pictures ---------- */
typedef struct { const char *name; Shape s; float w, h, ax, ay, ppu, tilt, ground, r, cy; } Sheet;
static const Sheet sheets[] = {
  {"cotton", cotton, 40, 62, 20, 55, 4.5f, 0.42f, 0.5f, 34, 26}, {"buzz", buzz, 52, 50, 26, 44, 4.5f, 0.42f, 0.34f, 30, 18}, {"turtle", turtle, 42, 46, 21, 36, 4.5f, 0.46f, 0.55f, 30, 14}, {"possum", possum, 56, 48, 27, 39, 4.5f, 0.46f, 0.5f, 34, 16}, {"ollie", ollie, 40, 46, 20, 38, 4.5f, 0.42f, 0.5f, 28, 16}, {"dilly", dilly, 44, 52, 22, 43, 4.5f, 0.42f, 0.5f, 32, 20},
  {"tangle", tangle, 46, 44, 23, 36, 4.5f, 0.42f, 0.5f, 28, 16}, {"slip", slip, 40, 42, 20, 35, 4.5f, 0.42f, 0.5f, 26, 15}, {"bundle", bundle, 48, 50, 24, 41, 4.5f, 0.42f, 0.5f, 32, 18}, {"snag", snag, 52, 56, 27, 45, 4.5f, 0.42f, 0.5f, 38, 20}, {"snarl", snarl, 120, 132, 60, 116, 3.6f, 0.38f, 0.5f, 78, 46},
  {"coin", coin, 15, 16, 7.5f, 13, 5, 0.12f, 0, 9, 6}, {"star", star, 18, 18, 9, 15, 5, 0.12f, 0, 11, 7}, {"heart", heart, 16, 16, 8, 13, 5, 0.12f, 0, 10, 6}, {"cage", cagef, 32, 42, 16, 35, 4.5f, 0.42f, 0.4f, 24, 13},
  {"curl", curl, 60, 48, 30, 36, 4, 0.42f, 0.4f, 42, 14}, {"zipper", zipper, 20, 34, 10, 17, 5, 0.10f, 0, 20, 0}, {"teeth", teeth, 14, 12, 7, 0, 5, 0, 0, 0, 0}, {"lasso", lasso, 42, 40, 21, 33, 4.2f, 0.42f, 0, 40, 14}, {"cord", cord, 6, 14, 3, 7, 4.2f, 0, 0, 9, 0}, {"hand", hand, 26, 40, 11, 2, 4.5f, 0, 0, 30, -17}, {"needle", needle, 22, 26, 3, 23, 5, 0, 0, 24, 11}, {"pin", pin, 10, 16, 5, 14, 5, 0.1f, 0, 12, 7}, {"tuft", tuft, 30, 30, 15, 15, 4, 0, 0, 18, 0},
};
int main(int argc, char **argv) {
  /* quilt <sheet> <T> <A> <B> <K> <I> <LID> <OUCH> <DRESS> <SPIN> <aa> <ppu scale> <seed> > raw RGBA, size on stderr */
  if (argc == 2 && !strcmp(argv[1], "list")) { for (size_t i = 0; i < sizeof sheets / sizeof *sheets; i++) printf("%s %g %g %g %g %g\n", sheets[i].name, sheets[i].w, sheets[i].h, sheets[i].ax, sheets[i].ay, sheets[i].ppu); return 0; }
  if (argc < 13) return 2; colors(); wind(5); const Sheet *q = 0; for (size_t i = 0; i < sizeof sheets / sizeof *sheets; i++) if (!strcmp(sheets[i].name, argv[1])) q = &sheets[i]; if (!q) return 3;
  T = atof(argv[2]); A = atof(argv[3]); B = atof(argv[4]); K = atoi(argv[5]); I = atoi(argv[6]); LID = atof(argv[7]); OUCH = atof(argv[8]); DRESS = atoi(argv[9]); SPIN = atof(argv[10]); studio(); S.aa = atoi(argv[11]); float z = atof(argv[12]); S.seed = argc > 13 ? atoi(argv[13]) : 1;
  S.w = q->w; S.h = q->h; S.ax = q->ax; S.ay = q->ay; S.ppu = q->ppu * z; S.tilt = q->tilt; S.ground = q->ground; hold = V(0, q->cy, 0); holdr = q->r;
  int W = (int)lroundf(S.w * S.ppu), H = (int)lroundf(S.h * S.ppu); uint8_t *o = calloc((size_t)W * H, 4); render(o, W * 4, q->s); fprintf(stderr, "%d %d", W, H); fwrite(o, 4, (size_t)W * H, stdout); free(o); return 0;
}
