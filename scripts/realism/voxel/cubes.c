/* What numpy is too slow for: triangles to cells, the air outside, faces to rectangles, the dark in hollows.
   Compiled on first use by native.py. Grids are [x][y][z], z runs fastest; directions 0..5 are +x -x +y -y +z -z.
   In a face u, v are z, y (x faces), x, z (y faces), x, y (z faces). */
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef int64_t i64;
#define AT(i, j, k) (((i64)(i) * ny + (j)) * nz + (k))
static const int AX[3][3] = {{0, 2, 1}, {1, 0, 2}, {2, 0, 1}};   /* across, u, v */

/* p: n x 3 corners x 3 in cells. For each cell the hit nearest to its middle: triangle (-1 none) and its two weights.
   A cell counts when the triangle meets one of the three lines through its middle: thin, and no path of cells leads through. */
void hits(const double *p, i64 n, i64 nx, i64 ny, i64 nz, int32_t *tri, float *w1, float *w2, float *far) {
  const i64 dim[3] = {nx, ny, nz}; const double e = 1e-7;
  for (i64 t = 0; t < n; t++) {
    const double *q = p + t * 9;
    for (int a = 0; a < 3; a++) {
      int b = (a + 1) % 3, c = (a + 2) % 3;
      double x0 = q[b], y0 = q[c], x1 = q[3 + b], y1 = q[3 + c], x2 = q[6 + b], y2 = q[6 + c], det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (fabs(det) < 1e-12) continue;
      i64 lo = (i64)ceil(fmin(x0, fmin(x1, x2)) - .5 - e), hi = (i64)floor(fmax(x0, fmax(x1, x2)) - .5 + e), lo2 = (i64)ceil(fmin(y0, fmin(y1, y2)) - .5 - e), hi2 = (i64)floor(fmax(y0, fmax(y1, y2)) - .5 + e);
      if (lo < 0) lo = 0; if (lo2 < 0) lo2 = 0; if (hi >= dim[b]) hi = dim[b] - 1; if (hi2 >= dim[c]) hi2 = dim[c] - 1;
      for (i64 i = lo; i <= hi; i++) for (i64 j = lo2; j <= hi2; j++) {
        double x = i + .5 - x0, y = j + .5 - y0, r = (x * (y2 - y0) - y * (x2 - x0)) / det, s = (y * (x1 - x0) - x * (y1 - y0)) / det;
        if (r < -e || s < -e || r + s > 1 + e) continue;
        double z = q[a] * (1 - r - s) + q[3 + a] * r + q[6 + a] * s; i64 k = (i64)floor(z);
        if (k < 0 || k >= dim[a]) continue;
        i64 at[3]; at[a] = k; at[b] = i; at[c] = j; i64 o = AT(at[0], at[1], at[2]); float d = (float)fabs(z - k - .5);
        if (tri[o] < 0 || d < far[o]) { tri[o] = (int32_t)t; w1[o] = (float)r; w2[o] = (float)s; far[o] = d; }
      }
    }
  }
}

/* Every cell a triangle touches at all, for rods and sheets thinner than a cell. Only cells still without a hit are written. */
void touched(const double *p, i64 n, i64 nx, i64 ny, i64 nz, int32_t *tri, float *w1, float *w2, float *far, double half) {
  const i64 dim[3] = {nx, ny, nz};
  for (i64 t = 0; t < n; t++) {
    const double *q = p + t * 9; i64 lo[3], hi[3]; double u[3], v[3], N[3];
    for (int a = 0; a < 3; a++) { lo[a] = (i64)floor(fmin(q[a], fmin(q[3 + a], q[6 + a])) - half); hi[a] = (i64)floor(fmax(q[a], fmax(q[3 + a], q[6 + a])) + half); if (lo[a] < 0) lo[a] = 0; if (hi[a] >= dim[a]) hi[a] = dim[a] - 1; u[a] = q[3 + a] - q[a]; v[a] = q[6 + a] - q[a]; }
    for (int a = 0; a < 3; a++) N[a] = u[(a + 1) % 3] * v[(a + 2) % 3] - u[(a + 2) % 3] * v[(a + 1) % 3];
    double nn = N[0] * N[0] + N[1] * N[1] + N[2] * N[2]; if (nn < 1e-18) continue;
    for (i64 i = lo[0]; i <= hi[0]; i++) for (i64 j = lo[1]; j <= hi[1]; j++) for (i64 k = lo[2]; k <= hi[2]; k++) {
      double m[3] = {i + .5, j + .5, k + .5}, r[3]; int out = 0;
      for (int a = 0; a < 3; a++) r[a] = q[a] - m[a];
      if (fabs(N[0] * r[0] + N[1] * r[1] + N[2] * r[2]) > half * (fabs(N[0]) + fabs(N[1]) + fabs(N[2]))) continue;
      double P[3][3]; for (int c = 0; c < 3; c++) for (int a = 0; a < 3; a++) P[c][a] = q[c * 3 + a] - m[a];
      for (int a = 0; a < 3 && !out; a++) if (fmin(P[0][a], fmin(P[1][a], P[2][a])) > half || fmax(P[0][a], fmax(P[1][a], P[2][a])) < -half) out = 1;
      for (int s = 0; s < 3 && !out; s++) for (int a = 0; a < 3 && !out; a++) {
        double E[3]; for (int x = 0; x < 3; x++) E[x] = P[(s + 1) % 3][x] - P[s][x];
        int b = (a + 1) % 3, c = (a + 2) % 3; double g[3]; for (int x = 0; x < 3; x++) g[x] = P[x][b] * E[c] - P[x][c] * E[b];
        double most = half * (fabs(E[b]) + fabs(E[c])); if (fmin(g[0], fmin(g[1], g[2])) > most || fmax(g[0], fmax(g[1], g[2])) < -most) out = 1;
      }
      if (out) continue;
      i64 o = AT(i, j, k); if (tri[o] >= 0 && far[o] < 1) continue;
      /* place on the triangle under the middle, pulled inside */
      double w[3] = {m[0] - q[0], m[1] - q[1], m[2] - q[2]}, uu = 0, uv = 0, vv = 0, wu = 0, wv = 0; for (int a = 0; a < 3; a++) { uu += u[a] * u[a]; uv += u[a] * v[a]; vv += v[a] * v[a]; wu += w[a] * u[a]; wv += w[a] * v[a]; }
      double D = uu * vv - uv * uv, a1 = (vv * wu - uv * wv) / D, a2 = (uu * wv - uv * wu) / D; a1 = fmax(0, fmin(1, a1)); a2 = fmax(0, fmin(1 - a1, a2));
      double d = 0; for (int a = 0; a < 3; a++) { double x = w[a] - u[a] * a1 - v[a] * a2; d += x * x; }
      if (tri[o] < 0 || 1 + d < far[o]) { tri[o] = (int32_t)t; w1[o] = (float)a1; w2[o] = (float)a2; far[o] = (float)(1 + d); }
    }
  }
}

/* The air: starts at the cells that hold 2 and runs through all that hold 0. Those it reaches hold 2 afterwards. The list keeps rows (first cell, last cell), not single cells: the open air of a garden would fill gigabytes. */
i64 air(uint8_t *g, i64 nx, i64 ny, i64 nz) {
  i64 size = nx * ny * nz, cap = 1 << 16, top = 0, count = 0; i64 *stack = malloc(cap * sizeof(i64)); const i64 page = ny * nz;
  for (i64 o = 0; o < size; o++) if (g[o] == 2) {      /* a row goes as far as there is air; what holds 2 beside it is a row of its own */
    i64 row = o - o % nz, a = o, b = o; while (a > row && !g[a - 1]) g[--a] = 2; while (b < row + nz - 1 && !g[b + 1]) g[++b] = 2;
    if (top + 2 > cap) { cap *= 2; stack = realloc(stack, cap * sizeof(i64)); } stack[top++] = a; stack[top++] = b; count += b - a + 1; o = b;
  }
  while (top) {
    i64 b = stack[--top], a = stack[--top], i = a / page, j = (a / nz) % ny; const i64 to[4] = {i > 0 ? -page : 0, i < nx - 1 ? page : 0, j > 0 ? -nz : 0, j < ny - 1 ? nz : 0};
    for (int w = 0; w < 4; w++) {
      if (!to[w]) continue; i64 row = a - a % nz + to[w], end = b + to[w];
      for (i64 o = a + to[w]; o <= end; o++) {
        if (g[o]) continue; i64 l = o, r = o; g[o] = 2; while (l > row && !g[l - 1]) g[--l] = 2; while (r < row + nz - 1 && !g[r + 1]) g[++r] = 2;
        if (top + 2 > cap) { cap *= 2; stack = realloc(stack, cap * sizeof(i64)); } stack[top++] = l; stack[top++] = r; count += r - l + 1; o = r;
      }
    }
  }
  free(stack); return count;
}

/* Rectangles. id: what each cell is (0 nothing); air: 2 where faces are seen from (NULL: wherever id is 0); kind[id]: cells of one kind may share a rectangle, 0 is never drawn;
   mix[id]: 1 = whatever their tone. out: direction, plane, u, v, width, height, id (0: several) and the number of the part. Returns their number, or -1 if there is no room. */
i64 rects(const uint16_t *id, const uint8_t *open, i64 nx, i64 ny, i64 nz, const uint16_t *kind, const uint8_t *mix, const uint16_t *part, i64 most, i64 split, int32_t *out, i64 cap) {
  const i64 dim[3] = {nx, ny, nz}, step[3] = {ny * nz, nz, 1}; i64 n = 0; i64 big = nx > ny ? nx : ny; if (nz > big) big = nz; uint16_t *mask = malloc(big * big * sizeof(uint16_t));
  for (int dir = 0; dir < 6; dir++) {
    int a = dir >> 1, ua = AX[a][1], va = AX[a][2], way = dir & 1 ? -1 : 1; i64 U = dim[ua], V = dim[va];
    for (i64 p = 0; p < dim[a]; p++) {
      int any = 0; i64 edge = (way > 0 ? p == dim[a] - 1 : p == 0);
      for (i64 v = 0; v < V; v++) { i64 o = p * step[a] + v * step[va]; uint16_t *row = mask + v * U; for (i64 u = 0; u < U; u++, o += step[ua]) { uint16_t c = id[o]; if (c && kind[c] && (edge ? open == NULL : open ? open[o + way * step[a]] == 2 : id[o + way * step[a]] == 0)) { row[u] = c; any = 1; } else row[u] = 0; } }
      if (!any) continue;
      for (i64 v = 0; v < V; v++) for (i64 u = 0; u < U;) {
        uint16_t c = mask[v * U + u]; if (!c) { u++; continue; }
        uint16_t k = kind[c]; int m = mix[c]; i64 w = 1, h = 1, wmax = most, hmax = most; if (split) { i64 l = split - u % split; if (l < wmax) wmax = l; l = split - v % split; if (l < hmax) hmax = l; }
        #define SAME(x) (m ? (x) && kind[x] == k && mix[x] : (x) == c)
        while (w < wmax && u + w < U && SAME(mask[v * U + u + w])) w++;
        for (; h < hmax && v + h < V; h++) { const uint16_t *row = mask + (v + h) * U + u; i64 x = 0; while (x < w && SAME(row[x])) x++; if (x < w) break; }
        int one = 1; for (i64 y = 0; y < h; y++) { uint16_t *row = mask + (v + y) * U + u; for (i64 x = 0; x < w; x++) { if (row[x] != c) one = 0; } }
        if (n >= cap) { free(mask); return -1; }
        int32_t *r = out + n * 8; r[0] = dir; r[1] = (int32_t)p; r[2] = (int32_t)u; r[3] = (int32_t)v; r[4] = (int32_t)w; r[5] = (int32_t)h; r[6] = one ? c : 0; r[7] = part[c]; n++;
        for (i64 y = 0; y < h; y++) memset(mask + (v + y) * U + u, 0, w * sizeof(uint16_t)); u += w;
      }
    }
  }
  free(mask); return n;
}

/* The cells under rectangles, row by row: what each is. */
void under(const uint16_t *id, i64 nx, i64 ny, i64 nz, const int32_t *r, i64 n, uint16_t *out) {
  const i64 step[3] = {ny * nz, nz, 1};
  for (i64 i = 0; i < n; i++, r += 8) { int a = r[0] >> 1; for (i64 y = 0; y < r[5]; y++) for (i64 x = 0; x < r[4]; x++) *out++ = id[r[1] * step[a] + (r[2] + x) * step[AX[a][1]] + (r[3] + y) * step[AX[a][2]]]; }
}

/* How much of the half of space in front of each face is free within `reach` cells: 0..1, one number a face in the order of under(). solid: 1 blocks. ground: cells below this height are floor, seen as half dark. */
void hollows(const uint8_t *solid, i64 nx, i64 ny, i64 nz, const int32_t *r, i64 n, int rays, double reach, double ground, float *out) {
  const i64 dim[3] = {nx, ny, nz}, step[3] = {ny * nz, nz, 1}; double *D = malloc(rays * 3 * sizeof(double));
  for (int k = 0; k < rays; k++) { double t = (k + .5) / rays, z = sqrt(1 - t), s = sqrt(t), f = k * 2.399963229728653; D[k * 3] = s * cos(f); D[k * 3 + 1] = s * sin(f); D[k * 3 + 2] = z; }
  for (i64 i = 0; i < n; i++, r += 8) {
    int a = r[0] >> 1, ua = AX[a][1], va = AX[a][2], way = r[0] & 1 ? -1 : 1;
    for (i64 y = 0; y < r[5]; y++) for (i64 x = 0; x < r[4]; x++) {
      double from[3], sum = 0; from[a] = r[1] + (way > 0 ? 1.02 : -.02); from[ua] = r[2] + x + .5; from[va] = r[3] + y + .5;
      for (int k = 0; k < rays; k++) {
        double d[3]; d[ua] = D[k * 3]; d[va] = D[k * 3 + 1]; d[a] = way * D[k * 3 + 2]; double hit = -1;
        i64 c[3]; double next[3], delta[3]; int st[3]; for (int q = 0; q < 3; q++) { c[q] = (i64)floor(from[q]); st[q] = d[q] > 0 ? 1 : -1; delta[q] = fabs(d[q]) > 1e-9 ? 1 / fabs(d[q]) : 1e18; next[q] = fabs(d[q]) > 1e-9 ? ((d[q] > 0 ? c[q] + 1 - from[q] : from[q] - c[q])) * delta[q] : 1e18; }
        double at = 0; while (at < reach) {
          int in = 1; for (int q = 0; q < 3; q++) if (c[q] < 0 || c[q] >= dim[q]) in = 0;
          if (c[1] < ground) { hit = at + reach * .5; break; }
          if (in && solid[c[0] * step[0] + c[1] * step[1] + c[2]]) { hit = at; break; }
          int q = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2); at = next[q]; next[q] += delta[q]; c[q] += st[q];
        }
        sum += hit < 0 || hit >= reach ? 1 : pow(hit / reach, .7);
      }
      *out++ = (float)(sum / rays);
    }
  }
  free(D);
}

/* A tone that only few of a cell's visible neighbours share gives way to the commonest one there. */
i64 tidy(uint16_t *id, i64 nx, i64 ny, i64 nz, const uint16_t *kind, int least) {
  i64 size = nx * ny * nz, n = 0; uint16_t *old = malloc(size * sizeof(uint16_t)); memcpy(old, id, size * sizeof(uint16_t));
  for (i64 i = 0; i < nx; i++) for (i64 j = 0; j < ny; j++) for (i64 k = 0; k < nz; k++) {
    uint16_t c = old[AT(i, j, k)]; if (!c) continue; uint16_t seen[26]; int many[26], m = 0, own = 0;
    for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { if (!(x || y || z)) continue; i64 a = i + x, b = j + y, d = k + z; if (a < 0 || b < 0 || d < 0 || a >= nx || b >= ny || d >= nz) continue; uint16_t o = old[AT(a, b, d)]; if (!o || kind[o] != kind[c]) continue; if (o == c) { own++; continue; } int q = 0; while (q < m && seen[q] != o) q++; if (q == m) { seen[m] = o; many[m++] = 0; } many[q]++; }
    if (own >= least || !m) continue; int best = 0; for (int q = 1; q < m; q++) if (many[q] > many[best]) best = q; if (many[best] > own) { id[AT(i, j, k)] = seen[best]; n++; }
  }
  free(old); return n;
}
