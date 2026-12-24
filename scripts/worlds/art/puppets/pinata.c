/* Piñata Drop: crepe paper, wet cloth, candy and one cage. One game unit is one unit here. Pieces hang around the point 0,0. */
#include "march.h"

static int INK, WHITE, CREAM, BLUSH, TONGUE, HOLE, WOODC, STEEL, GOLD, GOLDF, FEATHER, SHEEN, BEAK, WETC, WETD, DRIP, PINKF, C[7][3], EGGW, SPOT[5], CANDY[6], CLEAR, DILLYC[4], SKIN, SCARFC, ROPE, BULB[5], BULBOFF, CAP, HAPPYC[4], CLOTHD;
static void colors(void) {
  INK = mat(0x16101c, BEAD, 0, 0); WHITE = mat(0xfffdf6, PAPER, 0, 0); CREAM = mat(0xffe9c4, PAPER, 0, 0); BLUSH = mat(0xff8f9c, PAPER, 0, 0); TONGUE = mat(0xff6f86, PAPER, 0, 0); HOLE = mat(0x3a0f1e, PAPER, 0, 0); WOODC = mat(0xd09a5c, WOOD, 0, 0); STEEL = mat(0xc8cfdc, METAL, 0, 0); GOLD = mat(0xf7c23c, PLASTIC, 0, 0); GOLDF = mat(0xffc83d, FOIL, 0, 0);
  FEATHER = mat(0x231d46, WET, 0, 0); SHEEN = mat(0x3a45bc, WET, 0, 0); BEAK = mat(0x2b2730, PLASTIC, 0, 0); WETC = mat(0x7f8fae, WET, 0, 0); WETD = mat(0x5a6885, WET, 0, 0); DRIP = mat(0xa9c8ea, PLASTIC, 0, 0); PINKF = mat(0xff5fa8, CREPE, 0, 0); CLOTHD = mat(0x49546e, WET, 0, 0);
  uint32_t c[7][3] = {{0xff4f9a, 0xff86ba, 0x2fd0c8}, {0xffc62e, 0xffe06a, 0xff8a2a}, {0x5a57e0, 0x8a86ff, 0xd9d2ff}, {0x35b257, 0x74d36c, 0xff5fa8}, {0xf0362f, 0xff6a4a, 0x3fae4d}, {0x1fc3cf, 0x7fe6e6, 0xff5aa0}, {0xff8a2a, 0xfff2d8, 0x9a4fe0}};
  for (int i = 0; i < 7; i++) for (int j = 0; j < 3; j++) C[i][j] = mat(c[i][j], CREPE, 0, 0);
  EGGW = mat(0xf6f1ff, PLASTIC, 0, 0); uint32_t s[5] = {0xff4f9a, 0x1fc3cf, 0xffc62e, 0x7a5cf0, 0x46c05c}; for (int i = 0; i < 5; i++) SPOT[i] = mat(s[i], PLASTIC, 0, 0);
  uint32_t k[6] = {0xff4d6a, 0x33c5e8, 0xffd23f, 0x9b6bff, 0x59d977, 0xff9a3d}; for (int i = 0; i < 6; i++) CANDY[i] = mat(k[i], PLASTIC, 0, 0); CLEAR = mat(0xffffff, PLASTIC, 0, 0);
  uint32_t d[4] = {0xff5aa0, 0xffc62e, 0x1fc3cf, 0x9a62ee}; for (int i = 0; i < 4; i++) DILLYC[i] = mat(d[i], CREPE, 0, 0); SKIN = mat(0xe9b48c, CREPE, 0, 0); SCARFC = mat(0xf0362f, CREPE, 0, 0); ROPE = mat(0xc9a36a, THREAD, 0, 0);
  uint32_t b[5] = {0xff5a5a, 0xffcf4a, 0x4fd67a, 0x4fb4ff, 0xff7ad0}; for (int i = 0; i < 5; i++) BULB[i] = mat(b[i], PLASTIC, 0, 0); BULBOFF = mat(0x4a4658, PLASTIC, 0, 0); CAP = mat(0x2f6b54, PLASTIC, 0, 0);
  uint32_t h[4] = {0xff7fb2, 0xffd76a, 0x7fe0d6, 0xb79bff}; for (int i = 0; i < 4; i++) HAPPYC[i] = mat(h[i], CLOTH, 0, 0);
}

/* K: which piece. LX, LY: where it looks (-1 to 1). MOOD 0 calm, 1 excited, 2 yelling, 3 blinking. T: a loop. A, B: how far into a move. */
static float T, A, B, LX, LY, SPIN; static int K, MOOD, I;
static float wave(float o) { return sinf((T + o) * TAU); }
static float bow(v3 p, v3 a, v3 b, v3 mid, float r) { float d = 1e9f; v3 last = a; for (int i = 1; i <= 6; i++) { float k = i / 6.0f; v3 q = add(add(mul(a, (1 - k) * (1 - k)), mul(mid, 2 * k * (1 - k))), mul(b, k * k)); d = fminf(d, pill(p, last, q, r, r)); last = q; } return d; }

/** Rows of cut crepe paper glued around a shape. `along` runs down the rows, `around` runs along one row. Each strip lifts at its loose end. */
static void fringe(float d, float along, float around, float row, float strip, float lift, int a, int b) {
  if (d > lift * 2.2f) { PUTUV(d - lift, a, 0, 1); return; }
  float s = around / strip, id = floorf(s), f = s - id, t = along / row + (hash_i((int)id, (int)floorf(along / row), 3) - 0.5f) * 0.16f, r = floorf(t), k = t - r; /* k: 0 where it is glued, 1 at the loose end */
  float slit = smooth(0.5f, 0.34f, fabsf(f - 0.5f)) * 0.55f + 0.45f, up = lift * powf(k, 1.5f) * mixf(1, slit, k) * (0.8f + 0.4f * hash_i((int)id, (int)r, 9));
  float shade = 0.62f + 0.50f * k - 0.22f * (1 - slit) * k; PUTUV((d - up) * 0.62f, ((int)r & 1) ? b : a, 0, shade);
}
static void ball(v3 p, v3 c, float ra, float rb, float rc, int a, int b) { v3 q = sub(p, c); fringe(egg(q, ra, rb, rc), rb - q.y + 50, atan2f(q.x, q.z) * ra + 60, 3.0f, 1.9f, 1.15f, a, b); }
static void cone(v3 p, v3 at, float ang, float from, float to, float r, int a, int b) { v3 q = rz(sub(p, at), -ang); float h = sat((q.y - from) / (to - from)); float d = pill(q, V(0, from, 0), V(0, to, 0), r, 0.7f); fringe(d, 40 - q.y + from, atan2f(q.x, q.z) * mixf(r, 1, h) + 40, 2.5f, 1.7f, 0.8f, a, b); }

/** Round paper eyes that follow the aim. */
static void eyes(v3 p, float gap, float y, float z, float r, float r2, float lid) {
  for (int s = -1; s <= 1; s += 2) {
    float R = (s < 0 ? r : r2) * (MOOD == 1 ? 1.08f : MOOD == 2 ? 1.22f : 1); v3 e = sub(p, V(s * gap, y, z));
    if (MOOD == 3) { PUT(bow(e, V(-R * 0.8f, 0, R * 0.4f), V(R * 0.8f, 0, R * 0.4f), V(0, -R * 0.9f, R * 0.5f), 0.42f), INK); continue; }
    PUT(egg(e, R, R * 1.06f, R * 0.5f), WHITE); float pr = R * (MOOD == 2 ? 0.34f : 0.52f); PUT(egg(sub(e, V(LX * R * 0.42f, LY * R * 0.44f, R * 0.36f)), pr, pr * 1.06f, R * 0.26f), INK);
    PUT(egg(sub(e, V(LX * R * 0.42f - pr * 0.36f, LY * R * 0.44f + pr * 0.42f, R * 0.60f)), pr * 0.30f, pr * 0.30f, R * 0.10f), WHITE);
    if (lid > 0 && MOOD == 0) { float d = fmaxf(egg(e, R * 1.12f, R * 1.18f, R * 0.70f), -(e.y - R * (1.05f - lid * 1.05f))); PUT(d, C[K][0]); }
  }
}
static void brow(v3 p, float gap, float y, float z, float tilt, float w) { for (int s = -1; s <= 1; s += 2) PUT(pill(p, V(s * (gap - w), y - tilt, z), V(s * (gap + w), y + tilt, z - 0.4f), 0.62f, 0.55f), INK); }
static void grin(v3 p, float y, float z, float w, float h, int teeth, int tongue) { /* an open mouth */
  float o = MOOD == 2 ? 1.7f : MOOD == 1 ? 1.25f : 1; v3 q = sub(p, V(0, y, z)); float d = fmaxf(egg(q, w * (MOOD == 2 ? 0.8f : 1), h * o * 2, 1.1f), MOOD == 2 ? egg(q, w * 0.8f, h * o, 1.2f) : q.y); PUT(d, HOLE);
  if (tongue) PUT(fmaxf(egg(sub(q, V(0, -h * o * 1.45f, 0.4f)), w * 0.62f, h * 0.9f, 0.9f), MOOD == 2 ? 0 : q.y + 0.2f), TONGUE); if (teeth && MOOD != 2) PUT(box(sub(q, V(0, -0.45f, 0.75f)), w * 0.66f, 0.62f, 0.4f, 0.3f), WHITE);
}
static void smile(v3 p, float x, float y, float z, float w, float up) { PUT(bow(p, V(x - w, y, z), V(x + w, y, z), V(x, y - up, z + 0.5f), 0.48f), INK); }
static void blush(v3 p, float x, float y, float z) { for (int s = -1; s <= 1; s += 2) PUT(egg(sub(p, V(s * x, y, z)), 1.35f, 0.95f, 0.6f), BLUSH); }

/* ---------- the seven piñatas ---------- */
static void piece(v3 p) {
  v3 q = p; if (MOOD == 1) q = rz(q, 0.06f); const int *c = C[K];
  switch (K) {
    case 0: { /* the star: giddy */
      for (int i = 0; i < 7; i++) { float a = i * TAU / 7 + 0.0f; cone(q, V(0, 0, 0), a, 4.6f, 11.0f, 3.1f, c[2], c[1]); }
      ball(q, V(0, 0, 1), 7.4f, 7.4f, 6.6f, c[0], c[1]); eyes(q, 2.7f, 1.5f, 6.9f, 2.5f, 2.5f, 0); grin(q, -1.6f, 7.4f, 2.9f, 1.35f, 1, 1); blush(q, 5.4f, -1.2f, 5.6f); break; }
    case 1: { /* the sun: far too cool */
      for (int i = 0; i < 12; i++) { float a = i * TAU / 12; v3 r = rz(q, -a); PUT(pill(r, V(0, 6.8f, -0.6f), V(0, 11.0f, -0.6f), 1.9f, 0.55f), (i & 1) ? c[2] : c[1]); }
      ball(q, V(0, 0, 0.8f), 8.2f, 8.2f, 6.6f, c[0], c[1]); eyes(q, 3.0f, 1.3f, 6.7f, 2.45f, 2.45f, 0.42f); brow(q, 3.0f, 4.6f, 7.0f, 0.0f, 1.8f); if (MOOD == 2) grin(q, -2.6f, 7.2f, 2.8f, 1.3f, 0, 1); else smile(q, 0.8f, -2.4f, 7.5f, 2.9f, 2.6f); break; }
    case 2: { /* the moon: sleepy, in a nightcap */
      ball(q, V(0, -1.2f, 0), 9.2f, 9.0f, 7.0f, c[0], c[1]); v3 h = rz(sub(q, V(0.6f, 5.4f, 0)), -0.30f); float d = pill(h, V(0, 0, 0), V(1.5f, 6.6f, 0), 6.2f, 1.9f); d = fmaxf(d, -(h.y + 0.2f)); PUTUV(d, fmodf(h.y + 30, 3.4f) < 1.7f ? c[2] : c[1], 0, 1); PUTUV(ring(sub(h, V(0, 0.2f, 0)), 6.0f, 1.25f), c[2], 0, 1.05f); PUTUV(sphere(sub(q, V(6.6f, 9.0f, 1)), 2.2f) - 0.25f * sinf(q.x * 5) * sinf(q.y * 5), c[2], 0, 1.1f);
      eyes(q, 3.3f, -0.6f, 6.7f, 2.5f, 2.5f, 0.56f); if (MOOD == 2) grin(q, -4.0f, 6.6f, 2.2f, 1.2f, 0, 0); else PUT(egg(sub(q, V(0, -4.7f, 6.9f)), 1.5f, MOOD == 1 ? 2.0f : 1.25f, 0.8f), HOLE); blush(q, 5.9f, -3.2f, 5.0f); break; }
    case 3: { /* the cactus: shy */
      for (int s = -1; s <= 1; s += 2) { v3 a = rz(sub(q, V(s * 7.4f, 4.2f, -0.8f)), s * 0.55f); fringe(egg(a, 3.7f, 4.9f, 3.0f), 40 - a.y, atan2f(a.x, a.z) * 3.6f + 40, 2.4f, 1.7f, 0.8f, c[1], c[0]); PUT(sphere(sub(a, V(0, 5.2f, 0.4f)), 1.35f), c[2]); }
      fringe(egg(sub(q, V(0, -1.2f, 0.4f)), 7.6f, 9.4f, 6.2f), 40 - q.y, atan2f(q.x, q.z) * 7.4f + 40, 3.0f, 1.9f, 1.05f, c[0], c[1]); for (int i = 0; i < 5; i++) { float a = i * TAU / 5; PUT(egg(rz(sub(q, V(sinf(a) * 1.9f, 8.8f + cosf(a) * 1.9f, 1.6f)), a), 1.25f, 1.7f, 0.8f), c[2]); } PUT(sphere(sub(q, V(0, 8.8f, 2.3f)), 1.15f), C[1][0]);
      { float px[7] = {-5.4f, 5.6f, -4.6f, 4.8f, 0, -2.6f, 2.8f}, py[7] = {-2.6f, -3.4f, -7.0f, -7.4f, 6.0f, -9.0f, -8.8f}; for (int i = 0; i < 7; i++) { float z = 0.4f + 6.9f * sqrtf(fmaxf(0.05f, 1 - px[i] * px[i] / 60 - (py[i] + 1.2f) * (py[i] + 1.2f) / 92)); for (int s = -1; s <= 1; s += 2) PUT(pill(q, V(px[i] - 0.7f, py[i] + s * 0.7f, z), V(px[i] + 0.7f, py[i] - s * 0.7f, z), 0.22f, 0.22f), WHITE); } }
      eyes(q, 2.7f, 0.9f, 6.3f, 2.35f, 2.35f, 0); brow(q, 2.7f, 4.4f, 6.4f, -0.7f, 1.2f); if (MOOD == 2) grin(q, -2.6f, 6.6f, 2.0f, 1.2f, 0, 0); else smile(q, 0, -3.4f, 7.0f, 1.3f, MOOD == 1 ? 1.8f : -1.1f); blush(q, 5.0f, -1.7f, 5.4f); break; }
    case 4: { /* the chile: always cross */
      float d = pill(q, V(-1.2f, 2.0f, 0), V(0.2f, -4.6f, 0.4f), 7.9f, 5.4f); d = smin(d, pill(q, V(0.2f, -4.6f, 0.4f), V(5.6f, -10.2f, 0.6f), 5.0f, 0.9f), 2.0f); { float k = smooth(-2.0f, -8.0f, q.y); fringe(d, 40 - q.y * mixf(1, 0.66f, k) + q.x * 0.75f * k, atan2f(q.x - k * 3.4f, q.z) * mixf(7, 3.4f, k) + 40, 3.0f, 1.9f, mixf(1.05f, 0.45f, smooth(-6.0f, -10.0f, q.y)), c[0], c[1]); }
      for (int i = 0; i < 6; i++) { float a = i * TAU / 6 + 0.3f; PUT(pill(q, V(-1.2f, 9.2f, 0), V(-1.2f + sinf(a) * 5.2f, 7.2f, cosf(a) * 5.2f), 1.7f, 0.9f), c[2]); } PUT(bow(q, V(-1.2f, 9.0f, 0), V(2.0f, 12.4f, 0), V(-1.4f, 12.2f, 0), 0.95f), c[2]);
      eyes(q, 2.9f, 1.4f, 7.3f, 2.4f, 2.4f, 0); brow(sub(q, V(-0.2f, 0, 0)), 2.8f, 4.1f, 8.0f, 0.95f, 1.9f); if (MOOD == 2) grin(q, -2.2f, 7.4f, 2.5f, 1.3f, 1, 0); else smile(q, 0, -3.4f, 7.1f, 2.0f, -1.7f); break; }
    case 5: { /* the ice pop: tongue out */
      float d = smax(box(sub(q, V(0, -0.6f, 0)), 7.6f, 8.6f, 4.8f, 3.4f), len(V(q.x, q.y < 0.6f ? 0 : q.y - 0.6f, 0)) - 8.2f, 1.0f); d = smax(d, -sphere(sub(q, V(7.8f, 7.4f, 1)), 3.6f), 0.5f); d = smax(d, -sphere(sub(q, V(3.6f, 10.0f, 1)), 2.6f), 0.5f); int m = q.y < -4.4f ? c[2] : c[0]; fringe(d, 40 - q.y, q.x + 40 + (q.z < 0 ? 9 : 0), 2.95f, 1.9f, 1.0f, m, q.y < -4.4f ? BLUSH + 0 * m : c[1]);
      PUT(box(sub(q, V(0, -10.6f, 0)), 1.7f, 2.4f, 0.8f, 0.7f), WOODC); eyes(q, 3.0f, 1.6f, 5.4f, 2.7f, 2.2f, 0); if (MOOD == 2) grin(q, -2.0f, 5.6f, 2.6f, 1.4f, 0, 1); else { smile(q, 0, -1.8f, 6.0f, 2.8f, 2.4f); PUT(egg(rz(sub(q, V(1.5f, -4.0f, 6.2f)), 0.15f), 1.15f, 1.9f, 0.6f), TONGUE); } break; }
    case 6: { /* the donkey: not sure what is going on */
      for (int s = -1; s <= 1; s += 2) { v3 e = rz(sub(q, V(s * 4.3f, 3.2f, -1)), s * 0.42f); fringe(egg(sub(e, V(0, 4.6f, 0)), 2.9f, 6.2f, 1.9f), 40 - e.y, e.x + 40, 2.4f, 1.6f, 0.6f, c[0], c[2]); PUT(egg(sub(e, V(0, 4.4f, 1.5f)), 1.5f, 4.6f, 0.9f), BLUSH); }
      ball(q, V(0, -1.8f, 0), 7.5f, 7.6f, 6.4f, c[0], c[1]); ball(q, V(0, -6.4f, 3.4f), 6.2f, 4.0f, 4.8f, c[1], c[1]); for (int i = -1; i <= 1; i++) PUT(pill(q, V(i * 1.3f, 5.0f, 1), V(i * 2.4f, 9.6f - fabsf(i) * 1.6f, 2.8f), 1.35f, 0.7f), c[2]);
      for (int s = -1; s <= 1; s += 2) PUT(egg(sub(q, V(s * 2.2f, -4.6f, 8.6f)), 0.75f, 1.0f, 0.5f), INK); eyes(q, 3.1f, 1.0f, 6.1f, 2.7f, 2.7f, 0); if (MOOD == 2) grin(q, -6.8f, 8.7f, 2.6f, 1.1f, 0, 1); else { PUT(box(sub(q, V(0, -8.5f, 8.9f)), 1.7f, 1.05f, 0.4f, 0.35f), WHITE); PUT(box(sub(q, V(0, -8.5f, 9.3f)), 0.12f, 1.0f, 0.2f, 0.1f), INK); smile(q, 0, -6.6f, 9.0f, 3.0f, 1.7f); } break; }
  }
}
static void soggy(v3 p) { /* a wet one: papier-mache gone grey. It matches nothing until something bursts next to it */
  float w = 0.5f * sinf(p.x * 0.8f + 1) * sinf(p.y * 0.9f); PUT((egg(sub(p, V(0, -0.4f, 0)), 9.4f, 9.2f, 7.2f) - w) * 0.85f, WETC); for (int i = 0; i < 4; i++) { float x = -5.6f + i * 3.7f, l = 1.4f + 1.6f * hash_i(i, 2, 5); MELT(pill(p, V(x, -6.6f, 3), V(x, -8.6f - l, 3), 1.5f, 1.1f), WETC, 1.6f); } PUT(egg(sub(p, V(6.6f, 5.8f, 5.0f)), 1.0f, 1.5f, 0.8f), DRIP); PUT(egg(sub(p, V(-3.2f, -4.0f, 7.4f)), 0.8f, 1.3f, 0.7f), DRIP);
  for (int s = -1; s <= 1; s += 2) { PUT(bow(p, V(s * 3.1f - 1.8f, 0.8f, 7.2f), V(s * 3.1f + 1.8f, 0.8f, 7.2f), V(s * 3.1f, -0.9f, 7.8f), 0.5f), INK); PUT(pill(p, V(s * 1.6f, 4.0f, 7.0f), V(s * 4.8f, 2.6f, 6.6f), 0.55f, 0.5f), INK); } PUT(bow(p, V(-2.0f, -4.2f, 7.4f), V(2.0f, -4.2f, 7.4f), V(0, -2.4f, 8.0f), 0.45f), INK);
}
static void cascaron(v3 p) { /* a painted eggshell full of confetti. K 0 whole, 1 gold, 2 cracked */
  v3 q = rz(p, 0.12f + wave(0) * 0.05f); float d = egg(sub(q, V(0, -0.6f, 0)), 8.2f, 10.2f, 7.6f); d = smin(d, egg(sub(q, V(0, 3.0f, 0)), 6.2f, 7.2f, 5.8f), 2); int m = K == 1 ? GOLDF : EGGW; if (K != 1) { float zig = fabsf(fmodf(q.x + 40, 3.6f) - 1.8f) * 1.1f, y = q.y + zig; if (y > -0.6f && y < 1.6f) m = SPOT[0]; else if (y > 1.8f && y < 2.8f) m = SPOT[2]; else { float gx = q.x / 3.6f, gy = q.y / 3.3f, ox = ((int)floorf(gy + 20) & 1) * 0.5f, fx = gx + ox - roundf(gx + ox), fy = gy - floorf(gy) - 0.5f; if (fx * fx + fy * fy < 0.085f) m = SPOT[((int)roundf(gx + ox) + (int)floorf(gy) * 2 + 60) % 5]; } } PUT(d, m);
  if (K == 1) { for (int i = 0; i < 5; i++) { float a = i * TAU / 5; PUT(pill(q, V(sinf(a) * 0.6f, cosf(a) * 0.6f, 8.0f), V(sinf(a) * 3.4f, cosf(a) * 3.4f, 7.2f), 1.5f, 0.4f), WHITE); } }
  if (K == 2) { float px[6] = {-7, -3.6f, -1.2f, 1.6f, 4.4f, 7.4f}, py[6] = {0.6f, 3.0f, -0.6f, 2.6f, -0.4f, 2.4f}; for (int i = 0; i < 5; i++) { float z0 = 7.4f * sqrtf(fmaxf(0, 1 - px[i] * px[i] / 68)), z1 = 7.4f * sqrtf(fmaxf(0, 1 - px[i + 1] * px[i + 1] / 68)); PUT(pill(q, V(px[i], py[i], z0 + 0.4f), V(px[i + 1], py[i + 1], z1 + 0.4f), 0.42f, 0.42f), INK); } }
}
/* ---------- the grackles, black with a blue shine, and their cage ---------- */
static void bird(v3 p, float z, int fly) { /* faces left a little */
  v3 q = mul(p, 1 / z); PUT(egg(rz(sub(q, V(0, 0, 0)), -0.35f), 5.2f, 6.4f, 4.6f) * z, FEATHER); PUT(pill(q, V(3.0f, -4.6f, -1), V(9.4f, -9.4f, -2), 2.0f, 1.2f) * z, FEATHER); v3 h = sub(q, V(-2.2f, 7.0f, 0.8f)); PUT(sphere(h, 4.1f) * z, SHEEN); PUT(pill(h, V(-2.6f, 0.2f, 1.2f), V(-8.2f, -0.9f, 2.6f), 1.35f, 0.35f) * z, BEAK); if (MOOD == 1) PUT(pill(h, V(-2.6f, -1.4f, 1.2f), V(-7.0f, -3.4f, 2.4f), 0.9f, 0.3f) * z, BEAK);
  PUT(sphere(sub(h, V(-1.4f, 0.9f, 3.3f)), 1.45f) * z, GOLD); PUT(sphere(sub(h, V(-1.7f, 0.9f, 4.4f)), 0.72f) * z, INK); MELT(egg(sub(q, V(-2.0f, 2.6f, 2.0f)), 3.6f, 3.6f, 3.0f) * z, SHEEN, 0.8f);
  for (int s = -1; s <= 1; s += 2) { v3 w = sub(q, V(s < 0 ? -1.6f : 2.6f, 2.0f, s < 0 ? 2.6f : -2.6f)); if (fly) { w = rx(w, 0); w = rz(w, s * (0.55f + 0.85f * wave(0))); PUT(egg(sub(w, V(s * 7.0f, 1.2f, 0)), 7.6f, 2.7f, 1.2f) * z, s < 0 ? FEATHER : SHEEN); } else if (s < 0) PUT(egg(rz(sub(q, V(2.4f, -0.6f, 3.4f)), 0.5f), 2.6f, 5.4f, 1.6f) * z, SHEEN); }
  if (!fly) for (int s = 0; s < 2; s++) PUT(pill(q, V(-1.4f + s * 2.6f, -5.4f, 0.6f), V(-1.8f + s * 2.6f, -8.6f, 1.2f), 0.45f, 0.45f) * z, BEAK);
}
static void grackle(v3 p) { bird(sub(p, V(0, K ? 0 : 1.6f, 0)), 1, K); }
static void cage(v3 p) { /* K 0 shut with a bird inside, 1 open and empty */
  if (K == 0) bird(sub(p, V(0.6f, -2.2f, 0)), 0.78f, 0); v3 q = sub(p, V(0, -0.6f, 0)); PUT(drum(sub(q, V(0, -8.6f, 0)), 8.6f, 0.9f, 0.6f), GOLD);
  for (int i = 0; i < 12; i++) { float a = i * TAU / 12 + 0.12f; if (K && (i == 0 || i == 11 || i == 1)) continue; v3 u = V(sinf(a) * 8.0f, 0, cosf(a) * 8.0f); PUT(pill(q, V(u.x, -8.4f, u.z), V(u.x, 3.4f, u.z), 0.42f, 0.42f), STEEL); PUT(bow(q, V(u.x, 3.4f, u.z), V(0, 9.6f, 0), V(u.x * 0.96f, 8.8f, u.z * 0.96f), 0.42f), STEEL); }
  PUT(ring(sub(q, V(0, 3.4f, 0)), 8.0f, 0.5f), STEEL); PUT(ring(sub(q, V(0, -3.2f, 0)), 8.0f, 0.42f), STEEL); { v3 r = sub(q, V(0, 11.0f, 0)); PUT(ring(V(r.x, r.z, r.y), 1.5f, 0.5f), GOLD); }
}
/* ---------- the Wet Blanket ---------- */
static void blanket(v3 p) { /* a soaked blanket with a bad mood. A: how hard he cranks, B: how surprised, K 1: dry, colorful and happy */
  float dry = K; v3 q = p; float sway = wave(0) * 0.03f; q = rz(q, sway); float y = q.y, an = atan2f(q.x, q.z), rr = sqrtf(q.x * q.x + q.z * q.z);
  float R = y > 34 ? 0 : 11.5f + (34 - y) * 0.30f + sinf(an * 7 + y * 0.05f) * (0.4f + (34 - y) * 0.060f) + sinf(an * 3 + 1) * 1.1f, hem = 2.0f + sinf(an * 7 + 0.6f) * 1.8f + sinf(an * 4) * 1.2f; float d = smax(rr - R, -(y - hem), 1.5f); d = smax(d, y - 33, 3); d = smin(d * 0.72f, egg(sub(q, V(0, 33, 0)), 13.2f, 12.6f - B * 1.0f, 12.6f), 6);
  int m = WETC; if (dry > 0) { float s = y * 0.24f + sinf(an * 2) * 0.6f; m = HAPPYC[((int)floorf(s) + 40) % 4]; } else if (sinf(y * 0.55f) > 0.72f && y < 27) m = WETD; PUT(d, m); if (hem > 0 && d < 3) { float in = smax(smax(rr - R + 1.2f, y - hem - 0.4f, 0.5f), hem - 2.4f - y, 0.5f); PUT(in, CLOTHD); }
  for (int s = -1; s <= 1; s += 2) { /* corners that hang like ears */ v3 c = sub(q, V(s * 10.5f, 41, -1)); c = rz(c, s * (dry > 0 ? 0.7f : 1.9f)); MELT(pill(c, V(0, 0, 0), V(0, 8.5f, 0), 4.2f, 1.7f), m, 3); }
  for (int s = -1; s <= 1; s += 2) { float lift = s > 0 ? A : A * 0.2f; v3 a = V(s * 12, 24, 5), e = V(s * (22 + lift * 1.5f), 15 + lift * 14, 10); if (dry > 0) e = V(s * 21, 32 + 4 * wave(s * 0.25f), 8); MELT(pill(q, a, e, 4.4f, 3.4f), m, 3); PUT(sphere(sub(q, e), 3.7f), m); }
  float ez = 11.6f; for (int s = -1; s <= 1; s += 2) {
    if (dry > 0) { PUT(bow(q, V(s * 5.2f - 2.9f, 33.5f, ez + 0.8f), V(s * 5.2f + 2.9f, 33.5f, ez + 0.8f), V(s * 5.2f, 38.2f, ez + 1.4f), 0.85f), INK); PUT(egg(sub(q, V(s * 9.6f, 29.8f, ez - 2.6f)), 2.5f, 1.7f, 1.0f), BLUSH); continue; }
    float r = 4.3f + B * 1.0f; v3 e = sub(q, V(s * 5.2f, 34, ez)); PUT(egg(e, r, r, 2.3f), WHITE); PUT(egg(sub(e, V(LX * 1.5f, LY * 1.5f - 0.6f, 1.7f)), 1.8f - B * 0.6f, 1.9f - B * 0.6f, 0.9f), INK); if (B < 0.5f) PUT(fmaxf(egg(e, r * 1.12f, r * 1.14f, 3.1f), -(e.y - 0.9f)), WETD); PUT(pill(q, V(s * 1.7f, 38.0f + B * 4 - (1 - B) * 0.9f, ez + 2.0f), V(s * 9.4f, 39.4f + B * 2.4f, ez - 0.2f), 1.15f, 0.9f), CLOTHD); PUT(egg(sub(q, V(s * 6.0f, 28.6f, ez + 0.4f)), 2.4f, 0.8f, 0.7f), WETD);
  }
  if (dry > 0) { v3 u = sub(q, V(0, 29.4f, ez + 2.6f)); PUT(fmaxf(egg(u, 5.0f, 5.4f, 1.3f), u.y), HOLE); PUT(fmaxf(egg(sub(u, V(0, -4.0f, 0.4f)), 3.0f, 2.2f, 1.1f), u.y + 0.4f), TONGUE); }
  else if (B > 0.4f) PUT(egg(sub(q, V(0, 26, ez + 3.0f)), 2.8f, 3.6f, 1.4f), HOLE); else PUT(bow(q, V(-4.4f, 25.2f, ez + 3.2f), V(4.4f, 25.2f, ez + 3.2f), V(0, 30.4f, ez + 4.6f), 0.95f), INK);
  if (dry <= 0) for (int i = 0; i < 6; i++) { float a = i * TAU / 6 + 0.5f, r = 16.5f, z = cosf(a) * r, x = sinf(a) * r, f = fmodf(T + i * 0.37f, 1); if (z < -4) continue; PUT(egg(sub(q, V(x, 2.6f - f * 4.5f, z)), 0.9f, 1.4f + f * 0.4f, 0.9f), DRIP); }
}
/* ---------- Dilly, dressed as a piñata ---------- */
static void dilly(v3 p) { /* A: tossing (0 back, 1 forward), B: worried, K 1: cheering */
  float cheer = K == 1 ? 0.5f + 0.5f * wave(0) : 0; v3 q = p; q.y -= K == 1 ? fabsf(wave(0)) * 2 : 0; { v3 b = sub(q, V(0, 14, -2.6f)); float d = egg(b, 14.2f, 15.0f, 9.4f), r = 15 - b.y; int k = (int)floorf(r / 3.3f + 0.0f); fringe(d, r + 33, atan2f(b.x, b.z) * 13 + 80, 3.3f, 2.2f, 1.3f, DILLYC[(k + 12) % 4], DILLYC[(k + 12) % 4]); }
  ball(q, V(0, 10.6f, 3.0f), 8.4f, 9.6f, 7.2f, CREAM, CREAM); for (int s = -1; s <= 1; s += 2) { PUT(egg(sub(q, V(s * 6.2f, 2, 6.6f)), 3.8f, 2.4f, 5.2f), SKIN); float up = K == 1 ? 1 - 0.4f * cheer : s > 0 ? A : B; PUT(pill(q, V(s * 8.2f, 15, 4), mix3(V(s * 10.4f, 8.6f, 8.6f), V(s * 13.8f, 25.5f, 5), up), 2.2f, 2.4f), SKIN); }
  { v3 r = rx(sub(q, V(0, 18, 2.4f)), -0.12f); fringe(ring(r, 7.2f, 1.9f), r.y + 30, atan2f(r.z, r.x) * 8 + 40, 2.2f, 1.6f, 0.9f, SCARFC, SCARFC); }
  v3 h = sub(q, V(0, 26.4f, 3.4f)); ball(h, V(0, 0, 0), 8.6f, 7.8f, 7.4f, SKIN, SKIN); PUT(pill(h, V(0, -0.8f, 5.0f), V(0, -4.0f, 11.4f), 4.5f, 2.6f), SKIN); PUT(egg(sub(h, V(0, -3.6f, 13.8f)), 2.0f, 1.6f, 1.3f), TONGUE);
  { v3 c = rz(sub(h, V(1.4f, 6.4f, 0)), -0.16f); float cd = pill(c, V(0, 0, 0), V(0, 10.5f, 0), 5.2f, 0.7f); cd = fmaxf(cd, -c.y); PUTUV(cd, DILLYC[((int)floorf((c.y + c.x * 0.6f) / 2.6f) + 20) % 4], 0, 1); PUTUV(sphere(sub(c, V(0, 11.4f, 0)), 1.9f) - 0.3f * sinf(c.x * 6) * sinf(c.y * 6), DILLYC[1], 0, 1.1f); }
  for (int s = -1; s <= 1; s += 2) { v3 e = rz(sub(h, V(s * 6.2f, 5.0f, -1.2f)), s * 0.42f); PUT(egg(sub(e, V(0, 5.0f, 0)), 2.7f, 6.4f, 1.7f), SKIN); PUT(egg(sub(e, V(0, 4.8f, 1.0f)), 1.5f, 4.8f, 1.3f), BLUSH); if (K == 1) PUT(bow(h, V(s * 4.6f - 2.1f, 1.2f, 6.9f), V(s * 4.6f + 2.1f, 1.2f, 6.9f), V(s * 4.6f, 4.4f, 7.4f), 0.62f), INK); else { float r = 2.2f + B * 0.5f; PUT(egg(sub(h, V(s * 4.6f, 1.6f, 6.4f)), r, r * 1.12f, r * 0.8f), INK); PUT(egg(sub(h, V(s * 4.6f - 0.7f, 2.6f, 6.4f + r * 0.74f)), 0.62f, 0.62f, 0.3f), WHITE); } PUT(egg(sub(h, V(s * 5.8f, -2.0f, 6.1f)), 1.8f, 1.2f, 0.9f), BLUSH); }
}
/* ---------- things ---------- */
static void spoon(v3 p) { /* a long wooden spoon: the bowl is at the top */ PUT(pill(p, V(0, 0, 0), V(0, 26, 0), 1.7f, 1.5f), WOODC); v3 b = sub(p, V(0, 34, 0)); float d = egg(b, 9.2f, 9.8f, 3.6f); d = smax(d, -egg(sub(b, V(0, 0, 3.4f)), 7.6f, 8.2f, 4.0f), 0.8f); MELT(d, WOODC, 3); }
static void candy(v3 p) { v3 q = rz(p, 0.5f); q = rx(q, 0.2f); if (K < 3) { float an = atan2f(q.y, q.x) + sqrtf(q.x * q.x + q.y * q.y) * 0.5f; PUT(egg(q, 2.9f, 2.9f, 2.0f), sinf(an * 5) > 0 ? CANDY[K] : CLEAR); for (int s = -1; s <= 1; s += 2) { v3 w = sub(q, V(s * 3.4f, 0, 0)); float r = sqrtf(w.y * w.y + w.z * w.z), a = atan2f(w.y, w.z); PUT(fmaxf(fabsf(r - s * w.x * 0.8f) - 0.34f - 0.18f * sinf(a * 7), s * w.x - 2.5f) * 0.6f + (s * w.x < 0 ? 1 : 0), CANDY[K]); } }
  else if (K == 3) { v3 r = V(q.x, q.z, q.y - 1.2f); float an = atan2f(q.y - 1.2f, q.x), rad = sqrtf(q.x * q.x + (q.y - 1.2f) * (q.y - 1.2f)); PUT(drum(r, 3.4f, 1.1f, 0.9f), sinf(an * 1 + rad * 2.6f) > 0 ? CANDY[0] : CLEAR); PUT(pill(q, V(0, -2, 0), V(0, -6.4f, 0), 0.5f, 0.5f), CLEAR); } else if (K == 4) PUT(box(q, 3.2f, 1.6f, 1.6f, 0.7f), fmodf(q.x + 10, 2) < 1 ? CANDY[4] : CANDY[2]); else { PUT(egg(q, 2.6f, 2.6f, 2.6f), CANDY[5]); } }
static void bulb(v3 p) { v3 q = sub(p, V(0, 0, 0)); PUT(drum(sub(q, V(0, 3.6f, 0)), 1.7f, 1.3f, 0.4f), CAP); float d = egg(sub(q, V(0, -0.8f, 0)), 2.9f, 3.9f, 2.9f); PUT(d, A > 0.5f ? BULB[K] : BULBOFF); }

static void hand(v3 p) { /* shows how to aim: a folded paper hand. Its fingertip is at 0,0 */
  PUT(pill(p, V(0, -3.2f, 0), V(0.6f, -14, 0), 3.0f, 3.6f), CREAM); PUT(egg(sub(p, V(2.6f, -19.5f, 0)), 7.2f, 7.4f, 4.6f), CREAM); PUT(pill(p, V(-2.6f, -20.5f, 1), V(-7.6f, -15.0f, 1.6f), 3.2f, 2.6f), CREAM); for (int i = 0; i < 3; i++) PUT(pill(p, V(4.2f + i * 2.5f, -14.0f - i * 1.2f, 1.6f), V(4.2f + i * 2.2f, -19.2f - i * 0.6f, 3.2f), 2.2f, 2.0f), CREAM);
  for (int i = 0; i < 3; i++) { v3 c = sub(p, V(2.6f, -27.4f - i * 2.6f, 0)); fringe(egg(c, 7.6f, 3.0f, 5.4f), 12 - c.y, c.x + 40 + i, 3.0f, 1.8f, 1.2f, DILLYC[i], DILLYC[i]); }
}
static void star(v3 p) { /* a foil star tied to a piñata with a ribbon. SPIN turns it */
  v3 q = ry(p, SPIN); float a = atan2f(q.y, q.x) - PI / 2, r = sqrtf(q.x * q.x + q.y * q.y), k = fabsf(fmodf(a + TAU * 2 + TAU / 10, TAU / 5) - TAU / 10), R = 6.0f * cosf(PI / 5) / cosf(k - PI / 5) * 0.62f + (1 - k / (PI / 5)) * 2.2f; float d = smax((r - R) * 0.6f, fabsf(q.z) - 1.1f + r * 0.12f, 0.9f); PUT(d, GOLD);
}
static void crank(v3 p) { /* the wheel that lets the beam down. The game turns it */
  v3 q = V(p.x, p.z, p.y); PUT(ring(q, 8.6f, 1.15f), STEEL); PUT(drum(q, 2.6f, 1.6f, 0.7f), GOLD); for (int i = 0; i < 3; i++) PUT(pill(rz(p, i * TAU / 3), V(0, 0, 0), V(0, 8.4f, 0), 0.9f, 0.8f), STEEL); PUT(pill(p, V(0, 8.6f, 0.5f), V(0, 8.6f, 5.0f), 1.0f, 1.0f), STEEL); PUT(sphere(sub(p, V(0, 8.6f, 5.8f)), 2.2f), SCARFC);
}
typedef struct { const char *name; Shape s; float w, h, ax, ay, ppu, tilt, ground, r, cx, cy; } Sheet;
static const Sheet sheets[] = {
  {"piece", piece, 27, 29, 13.5f, 14.5f, 5, 0.04f, 0, 17, 0, 0}, {"soggy", soggy, 25, 27, 12.5f, 12.5f, 5, 0.04f, 0, 16, 0, -1}, {"cascaron", cascaron, 24, 26, 12, 13, 5, 0.04f, 0, 14, 0, 0}, {"cage", cage, 25, 28, 12.5f, 15, 5, 0.10f, 0, 16, 0, 0},
  {"grackle", grackle, 40, 32, 20, 16, 4.5f, 0.05f, 0, 20, 0, 0}, {"blanket", blanket, 66, 60, 33, 54, 4.2f, 0.12f, 0, 38, 0, 24}, {"dilly", dilly, 44, 56, 22, 50, 4.4f, 0.20f, 0, 32, 0, 21}, {"spoon", spoon, 22, 50, 11, 46, 4.5f, 0.05f, 0, 30, 0, 20}, {"candy", candy, 16, 14, 8, 7, 5, 0.1f, 0, 9, 0, 0}, {"bulb", bulb, 9, 13, 4.5f, 6, 5, 0.05f, 0, 7, 0, 0},
  {"hand", hand, 26, 40, 11, 3, 4.5f, 0, 0, 26, 0, -17}, {"crank", crank, 24, 24, 12, 12, 4.5f, 0.12f, 0, 16, 0, 0}, {"star", star, 14, 14, 7, 7, 5.5f, 0.05f, 0, 9, 0, 0},
};
int main(int argc, char **argv) {
  /* pinata <sheet> <T> <A> <B> <K> <I> <LX> <LY> <MOOD> <SPIN> <aa> <scale> <seed> */
  if (argc == 2 && !strcmp(argv[1], "list")) { for (size_t i = 0; i < sizeof sheets / sizeof *sheets; i++) printf("%s %g %g %g %g %g\n", sheets[i].name, sheets[i].w, sheets[i].h, sheets[i].ax, sheets[i].ay, sheets[i].ppu); return 0; }
  if (argc < 13) return 2; colors(); const Sheet *q = 0; for (size_t i = 0; i < sizeof sheets / sizeof *sheets; i++) if (!strcmp(sheets[i].name, argv[1])) q = &sheets[i]; if (!q) return 3;
  T = atof(argv[2]); A = atof(argv[3]); B = atof(argv[4]); K = atoi(argv[5]); I = atoi(argv[6]); LX = atof(argv[7]); LY = atof(argv[8]); MOOD = atoi(argv[9]); SPIN = atof(argv[10]); studio(); S.aa = atoi(argv[11]); float z = atof(argv[12]); S.seed = argc > 13 ? atoi(argv[13]) : 1; (void)I; (void)SPIN; (void)wave;
  /* party light: warm lamps from above, pink and blue from the sides */
  S.key = norm(V(-0.42f, 0.80f, 0.72f)); S.keyc = V(2.2f, 1.95f, 1.62f); S.sky = V(0.62f, 0.52f, 0.72f); S.bounce = V(0.60f, 0.28f, 0.46f); S.rimd = norm(V(0.8f, -0.1f, -0.4f)); S.rimc = V(0.55f, 0.85f, 1.15f); S.fuzz = 0;
  S.w = q->w; S.h = q->h; S.ax = q->ax; S.ay = q->ay; S.ppu = q->ppu * z; S.tilt = q->tilt; S.ground = q->ground; hold = V(q->cx, q->cy, 0); holdr = q->r;
  int W = (int)lroundf(S.w * S.ppu), H = (int)lroundf(S.h * S.ppu); uint8_t *o = calloc((size_t)W * H, 4); render(o, W * 4, q->s); fprintf(stderr, "%d %d", W, H); fwrite(o, 4, (size_t)W * H, stdout); free(o); return 0;
}
