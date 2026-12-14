// Fastest Top-10 Word Frequency Sprint in Node.
//
// One pass over the raw bytes with a custom open-addressing hash table in a
// single Int32Array (stride 6: start, length, count, pack1, pack2, hash).
// The first twelve letters of a word are packed exactly, five bits each,
// into pack1 (letters 1-6) and pack2 (letters 7-12), so words up to twelve
// letters are compared exactly with two integer compares and no string is
// ever allocated for them. Longer words fold their tail into pack2 as a
// hash and are verified byte by byte from letter 7 on (pack1 already pins
// the first six letters exactly), so a hash collision can never merge two
// different words. Only the ten winning words are turned into strings.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let name = '';
for (const f of readdirSync(inDir)) {
  if (f.endsWith('.in')) { name = f; break; }
}
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

// Table sized from the input length; grows (rehashing by stored hash) if
// the distinct-word count passes 70% load.
let cap = 1 << 14;
while (cap < n / 40 && cap < (1 << 21)) cap <<= 1;
let mask = cap - 1;
let limit = (cap * 0.7) | 0;
let tab = new Int32Array(cap * 6);
let used = 0;

function grow() {
  const old = tab, oldCap = cap;
  cap <<= 1;
  mask = cap - 1;
  limit = (cap * 0.7) | 0;
  tab = new Int32Array(cap * 6);
  for (let i = 0; i < oldCap; i++) {
    const o = i * 6;
    if (old[o + 2] === 0) continue;
    let j = old[o + 5] & mask;
    while (tab[j * 6 + 2] !== 0) j = (j + 1) & mask;
    const d = j * 6;
    tab[d] = old[o];
    tab[d + 1] = old[o + 1];
    tab[d + 2] = old[o + 2];
    tab[d + 3] = old[o + 3];
    tab[d + 4] = old[o + 4];
    tab[d + 5] = old[o + 5];
  }
}

// Whitespace bytes (space, tab, LF, CR) are all <= 32 and letters are
// >= 97, so one comparison separates them.
let i = 0;
while (i < n) {
  while (i < n && buf[i] <= 32) i++;
  if (i >= n) break;
  const st = i;
  let p1 = 0, p2 = 0, pos = 0;
  while (i < n && buf[i] > 32) {
    const v = buf[i] - 96; // a=1 .. z=26
    if (pos < 6) p1 = (p1 << 5) | v;
    else if (pos < 12) p2 = (p2 << 5) | v;
    else p2 = Math.imul(p2, 37) ^ v;
    pos++;
    i++;
  }
  let h = Math.imul(p1 ^ Math.imul(p2, 0x9e3779b1) ^ pos, 0x7feb352d);
  h ^= h >>> 15;
  let j = h & mask;
  for (;;) {
    const o = j * 6;
    const c = tab[o + 2];
    if (c === 0) {
      tab[o] = st;
      tab[o + 1] = pos;
      tab[o + 2] = 1;
      tab[o + 3] = p1;
      tab[o + 4] = p2;
      tab[o + 5] = h;
      if (++used > limit) grow();
      break;
    }
    if (tab[o + 1] === pos && tab[o + 3] === p1 && tab[o + 4] === p2) {
      if (pos <= 12) { tab[o + 2] = c + 1; break; }
      const s2 = tab[o];
      // Long words (the brief's longest share a 2,999-letter prefix) are
      // verified with the native memcmp instead of a byte loop.
      let eq;
      if (pos > 48) {
        eq = buf.compare(buf, s2 + 6, s2 + pos, st + 6, st + pos) === 0;
      } else {
        eq = true;
        for (let k = 6; k < pos; k++) {
          if (buf[st + k] !== buf[s2 + k]) { eq = false; break; }
        }
      }
      if (eq) { tab[o + 2] = c + 1; break; }
    }
    j = (j + 1) & mask;
  }
}

// Byte-wise lexicographic compare of two words in the buffer; a word that
// is a prefix of the other comes first.
function lexCmp(aSt, aLen, bSt, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  if (m > 48) {
    const d = buf.compare(buf, bSt, bSt + m, aSt, aSt + m);
    return d !== 0 ? d : aLen - bLen;
  }
  for (let k = 0; k < m; k++) {
    const d = buf[aSt + k] - buf[bSt + k];
    if (d !== 0) return d;
  }
  return aLen - bLen;
}

// Keep the best ten, sorted by count descending then word ascending. Once
// full, most entries are rejected by the count check alone.
const top = [];
for (let j = 0; j < cap; j++) {
  const o = j * 6;
  const c = tab[o + 2];
  if (c === 0) continue;
  const st = tab[o], len = tab[o + 1];
  if (top.length === 10) {
    const w = top[9];
    if (c < w[2]) continue;
    if (c === w[2] && lexCmp(st, len, w[0], w[1]) >= 0) continue;
  }
  let p = top.length;
  while (p > 0) {
    const t = top[p - 1];
    if (t[2] > c) break;
    if (t[2] === c && lexCmp(t[0], t[1], st, len) < 0) break;
    p--;
  }
  top.splice(p, 0, [st, len, c]);
  if (top.length > 10) top.pop();
}

let out = '';
for (const t of top) {
  out += buf.toString('latin1', t[0], t[0] + t[1]) + ' ' + t[2] + '\n';
}
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
