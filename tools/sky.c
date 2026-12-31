// sky.c: paints the two skies of the app, the same clouds by day and by night (img/sky-day.webp, img/sky-night.webp).
//   gcc -O3 -march=native -ffast-math -o /tmp/sky tools/sky.c -lm -lpthread && /tmp/sky WIDTH HEIGHT 0|1 out.ppm   (1 = night)
// A sea of clouds (that is what Yunhai means) under open sky, marched as real volume with light from the upper left by day
// and from the moon, upper right, by night. Run once by hand; the app only shows the pictures (css/sky.css).
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { V r = { x, y, z }; return r; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static V mix(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V nrm(V a) { return mul(a, 1 / sqrtf(dot(a, a))); }
static float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
#define N 128
static float A[N][N][N], B[N][N][N];
static unsigned hs(unsigned a, unsigned b, unsigned c, unsigned s) { unsigned h = a * 73856093u ^ b * 19349663u ^ c * 83492791u ^ s * 2654435761u; h ^= h >> 13; h *= 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ h >> 13; }
static float h1(int a, int b, int c, unsigned s) { return (hs(a, b, c, s) & 0xffffff) / 16777216.f; }
static float worley(float x, float y, float z, int n, unsigned s) {
  x *= n; y *= n; z *= n; int i = x, j = y, k = z; float m = 9;
  for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) {
    int p = (i + a + n) % n, q = (j + b + n) % n, r = (k + c + n) % n;
    float dx = i + a + h1(p, q, r, s) - x, dy = j + b + h1(p, q, r, s + 1) - y, dz = k + c + h1(p, q, r, s + 2) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
  return 1 - fminf(1, sqrtf(m)); }
static float gr(int i, int j, int k, float x, float y, float z, int n, unsigned s) { unsigned h = hs((i + n) % n, (j + n) % n, (k + n) % n, s) & 15; float u = h < 8 ? x : y, w = h < 4 ? y : h == 12 || h == 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -w : w); }
static float perlin(float x, float y, float z, int n, unsigned s) {
  x *= n; y *= n; z *= n; int i = x, j = y, k = z; x -= i; y -= j; z -= k; float u = x * x * x * (x * (x * 6 - 15) + 10), w = y * y * y * (y * (y * 6 - 15) + 10), t = z * z * z * (z * (z * 6 - 15) + 10), r[2];
  for (int c = 0; c < 2; c++) { float a = gr(i, j, k + c, x, y, z - c, n, s), b = gr(i + 1, j, k + c, x - 1, y, z - c, n, s), d = gr(i, j + 1, k + c, x, y - 1, z - c, n, s), e = gr(i + 1, j + 1, k + c, x - 1, y - 1, z - c, n, s); r[c] = (a + (b - a) * u) * (1 - w) + (d + (e - d) * u) * w; }
  return r[0] + (r[1] - r[0]) * t; }
static void *fill(void *q) { long id = (long)q; for (int i = id; i < N; i += 4) for (int j = 0; j < N; j++) for (int k = 0; k < N; k++) {
    float x = i / (float)N, y = j / (float)N, z = k / (float)N, p = 0, a = .5f; for (int o = 0, n = 4; o < 4; o++, n *= 2, a *= .5f) p += a * perlin(x, y, z, n, 7 + o); p = cl(.5f + p * .9f, 0, 1);
    float w = worley(x, y, z, 4, 21) * .625f + worley(x, y, z, 8, 31) * .25f + worley(x, y, z, 16, 41) * .125f;
    A[i][j][k] = cl(w + p * (1 - w) * .55f - .08f, 0, 1); B[i][j][k] = worley(x, y, z, 6, 51) * .55f + worley(x, y, z, 12, 61) * .3f + worley(x, y, z, 24, 71) * .15f; } return 0; }
static float tx(float T[N][N][N], V p) {
  p = mul(p, N); float fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z), x = p.x - fx, y = p.y - fy, z = p.z - fz; int i = (int)fx & 127, j = (int)fy & 127, k = (int)fz & 127, a = i + 1 & 127, b = j + 1 & 127, c = k + 1 & 127;
#define L(u, w, t) ((u) + ((w) - (u)) * (t))
  return L(L(L(T[i][j][k], T[a][j][k], x), L(T[i][b][k], T[a][b][k], x), y), L(L(T[i][j][c], T[a][j][c], x), L(T[i][b][c], T[a][b][c], x), y), z); }
static int W, H, night, fine = 1; static unsigned char *out; static V sun;
static float VH = .60f, FOV = 1.02f;
#define TOP 6.4f
// the sea below: billows up to about 1.4 high, and far off a few towers that stand over the horizon
static float sea(V p, int f) {
  if (p.y > TOP || p.y < 0) return 0;
  float far = ss(9, 24, p.z), low = tx(A, v(p.x * .021f + .13f, .31f, p.z * .021f + .4f)), tw = far * ss(.36f, .62f, low + .10f * ss(4, 26, p.x) + .05f * ss(6, 24, -p.x)), top = 1.25f + 2.6f * (low - .45f) + 4.6f * tw;
  float h = p.y / top; if (h > 1.25f) return 0;
  float n = tx(A, v(p.x * .078f, p.y * .11f + .2f, p.z * .078f)) * .70f + tx(A, v(p.x * .24f + .5f, p.y * .26f, p.z * .24f)) * .30f, d = n - (.18f + .62f * h * h) + .10f * (1 - h);
  if (d <= 0) return 0; if (f) { float e = tx(B, v(p.x * .62f, p.y * .66f, p.z * .62f)) * .65f + tx(B, v(p.x * 1.7f, p.y * 1.7f, p.z * 1.7f)) * .35f; d -= (1 - e) * .20f * (1 - ss(.0f, .5f, d) * .6f); }
  return d > 0 ? fminf(d * 3.2f, 1) : 0; }
// floating in the open: a few fair-weather clouds seen from the side, thinned out where words stand
#define LO 15.f
#define HI 25.f
static float high(V p, int f) {
  float z = (p.z - LO) / (HI - LO); if (z < 0 || z > 1 || p.y < 5.4f) return 0; float ce = -1;
  static const float C[][5] = { { -2.4f, 13.0f, 19, 4.2f, 1.9f }, { 4.6f, 9.2f, 21, 3.6f, 1.5f }, { -6.2f, 7.6f, 20, 2.8f, 1.1f }, { 10.8f, 13.4f, 20, 5.2f, 2.3f }, { -12.0f, 11.2f, 20, 5.6f, 2.4f }, { 13.2f, 8.2f, 21, 3.4f, 1.3f }, { -8.4f, 14.6f, 21, 2.2f, .8f }, { 1.4f, 15.2f, 20, 1.5f, .5f } };
  for (int i = 0; i < 8; i++) { float dx = (p.x - C[i][0]) / C[i][3], dy = (p.y - C[i][1]) / C[i][4], dz = (p.z - C[i][2]) / (C[i][3] * .8f); if (dy < 0) dy *= 1.9f; float r = 1 - (dx * dx + dy * dy + dz * dz); if (r > ce) ce = r; }
  if (ce < -.6f) return 0; float n = tx(A, v(p.x * .085f + .3f, p.y * .10f + .1f, p.z * .085f)) * .6f + tx(A, v(p.x * .23f, p.y * .25f, p.z * .23f + .4f)) * .4f, d = n - .72f + .46f * ce;
  if (d <= 0) return 0; if (f) { float e = tx(B, v(p.x * .42f, p.y * .45f, p.z * .42f)) * .6f + tx(B, v(p.x * 1.2f, p.y * 1.2f, p.z * 1.2f)) * .4f; d -= (1 - e) * .24f; }
  return d > 0 ? fminf(d * 1.9f, 1) : 0; }
static V hexc(int c) { return v(powf((c >> 16) / 255.f, 2.2f), powf((c >> 8 & 255) / 255.f, 2.2f), powf((c & 255) / 255.f, 2.2f)); }
static V skyc(float up) {   // up: 0 at the horizon, 1 at the top edge
  if (night) { V a = hexc(0x0a1230), b = hexc(0x152452), c = hexc(0x26356f), d = hexc(0x4d4680); return up > .45f ? mix(b, a, ss(.45f, 1, up)) : up > .3f ? mix(c, b, ss(.3f, .45f, up)) : mix(d, c, ss(.04f, .3f, up)); }
  V a = hexc(0x84b9ec), b = hexc(0xa9d0f2), c = hexc(0xcde2fb), d = hexc(0xffd8d6); return up > .62f ? mix(b, a, ss(.62f, 1, up)) : up > .34f ? mix(c, b, ss(.34f, .62f, up)) : mix(d, c, ss(.05f, .34f, up)); }
static float shade(V p, float (*D)(V, int), float s0) { float s = 0, l = s0; for (int i = 0; i < 7; i++) { p = add(p, mul(sun, l)); s += D(p, i < 3) * l; l *= 1.45f; } return s; }
static V march(V o, V d, float a, float b, float (*D)(V, int), float st, float sig, V bg, float haze) {
  float T = 1, t = a; V c = v(0, 0, 0); float mu = dot(d, sun), ph = .75f + .55f * powf(cl(mu, 0, 1), 6);
  V lit = night ? mul(v(.25f, .46f, 1.12f), .27f) : v(1.14f, 1.00f, .92f), amb0 = night ? v(.004f, .009f, .038f) : v(.18f, .33f, .62f), amb1 = night ? v(.008f, .017f, .066f) : v(.36f, .52f, .80f), ros = night ? v(.10f, .058f, .17f) : v(1.0f, .60f, .62f);
  while (t < b && T > .012f) { float dt = st * (.6f + t * .11f); V p = add(o, mul(d, t)); float q = D(p, 1);
    if (q > .001f) { float od = shade(p, D, .09f + t * .004f), be = expf(-od * sig * .55f) * .74f + expf(-od * sig * .12f) * .26f, pw = 1 - .45f * expf(-q * 5); float h = cl(p.y / (D == sea ? 2.2f : HI), 0, 1);
      V am = mix(amb0, amb1, cl(h * 1.1f, 0, 1)), l = add(mul(lit, be * ph * pw), am); float f = 1 - expf(-t * haze); f *= f; if (D == sea) l = mix(l, mix(bg, ros, .42f), f * .86f); else l = mix(l, bg, f);
      float x = expf(-q * sig * dt); c = add(c, mul(l, T * (1 - x))); T *= x; t += dt; } else t += dt * 1.35f; }
  return add(c, mul(bg, T)); }
static void *work(void *q) { long id = (long)q; for (int y = id; y < H; y += 4) for (int x = 0; x < W; x++) {
    V s = v(0, 0, 0); for (int k = 0; k < fine; k++) { float u = (x + (k & 1) * .5f + .25f) / W - .5f, w = (y + (k >> 1) * .5f + .25f) / H; V d = nrm(v(u * FOV * W / H * .75f * 1.34f, (VH - w) * FOV, 1)), o = v(0, 2.75f, 0);
      float up = (VH - w) / VH; V bg = skyc(up);
      if (night) { float mx = u - .22f * 1.f, my = (w - .15f) * H / (float)W; bg = add(bg, mul(v(.004f, .009f, .030f), expf(-(mx * mx + my * my) * 7))); } else { float mx = u + .5f, my = w * H / (float)W; bg = add(bg, mul(v(.17f, .11f, .10f), expf(-(mx * mx + my * my) * 5))); }
      if (d.y > .02f) bg = march(o, d, LO / d.z, HI / d.z, high, .055f, night ? 1.5f : 1.9f, bg, .012f);
      float jit = (hs(x, y, k, 9) & 1023) / 1023.f, a = 2.2f + jit * .12f, b = 90; if (d.y < 0) b = fminf(b, (o.y - .0f) / -d.y); else b = fminf(b, (TOP - o.y) / fmaxf(d.y, 1e-4f)); if (d.y < 0) a = fmaxf(a, 0);
      if (d.y > -2 && b > a) bg = march(o, d, a, b, sea, fine > 1 ? .05f : .085f, 5.2f, bg, .030f); s = add(s, bg); }
    s = mul(s, 1.f / fine); float g[3] = { s.x, s.y, s.z }; for (int c = 0; c < 3; c++) { float e = g[c]; if (!night) e = e < .7f ? e : .7f + .3f * (1 - expf(-(e - .7f) / .3f)); out[(y * W + x) * 3 + c] = cl(powf(e, 1 / 2.2f) * 255 + (hs(x, y, c, 3) & 255) / 255.f, 0, 255); } } return 0; }
int main(int n, char **a) { W = atoi(a[1]); H = atoi(a[2]); night = atoi(a[3]); fine = n > 5 ? atoi(a[5]) : 1; out = malloc(W * H * 3); sun = night ? nrm(v(.66f, .36f, .40f)) : nrm(v(-.80f, .36f, .06f)); pthread_t t[4];
  for (long i = 0; i < 4; i++) pthread_create(t + i, 0, fill, (void *)i); for (int i = 0; i < 4; i++) pthread_join(t[i], 0); for (long i = 0; i < 4; i++) pthread_create(t + i, 0, work, (void *)i); for (int i = 0; i < 4; i++) pthread_join(t[i], 0);
  FILE *f = fopen(a[4], "wb"); fprintf(f, "P6 %d %d 255\n", W, H); fwrite(out, 1, W * H * 3, f); fclose(f); return 0; }
