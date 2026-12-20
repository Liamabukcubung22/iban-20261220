'use strict';
// Fastest bulk IBAN checksum validator (make.fun bounty
// u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).
//
// One candidate per input line; answer "<CC> VALID" / "<CC> INVALID", or
// "XX INVALID" when the first two non-space characters are not both ASCII
// letters. Valid iff, spaces stripped and a-z upper-cased, the line is
// 15..34 chars, matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the rearranged
// number (first 4 chars moved to the end, A-Z -> 10..35) is 1 mod 97.
// No country list is consulted.
//
// Method, chosen by local benchmarks on the 95,189-line practice test
// against a reference-style byte loop (scan every byte, reduce mod 97
// whenever the accumulator passes 1e7):
//   * Single pass over the raw input Buffer; no per-line string, no
//     regex, no BigInt. A 256-entry Int8 table maps a byte to its value:
//     digits 0..9, letters either case 10..35, everything else -1.
//     Bytes >= 128 map to -1, which is exactly right: a non-ASCII letter
//     is never a leading ASCII letter and never matches the pattern, so
//     byte-wise length counting can only over-count a line that is
//     already invalid.
//   * The body (chars from position 4 on) is accumulated as it streams
//     past: rem = rem*10+d for a digit, rem*100+v for a letter, reduced
//     mod 97 only once rem passes 1e7. That bound keeps rem*100 inside
//     V8's 31-bit SMI range; a larger threshold (1e13, still exact in a
//     double) measured slower because the accumulator leaves SMI land.
//     Two adjacent body digits are taken in one step (rem*100 + pair).
//   * The head contributes at end of line: the rearranged number is
//     body * 10^6 + head and 10^6 mod 97 = 27, so the check is
//     (rem*27 + head) % 97 === 1, head = c0*10000 + c1*100 + d2*10 + d3.
//   * A pattern-breaking character only sets a bad flag and the scan
//     continues to the newline. Skipping the rest of a bad line with
//     Buffer.indexOf measured slower: the native call costs more than
//     scanning the few remaining bytes in the already-hot loop.
//   * Answers are written byte by byte into a preallocated output
//     Buffer, grown by doubling only if a test ever outgrows it.
const fs = require('fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = fs.readdirSync(inDir);
let inName = files[0];
for (let k = 0; k < files.length; k++) {
  if (files[k].endsWith('.in')) { inName = files[k]; break; }
}
const buf = fs.readFileSync(inDir + '/' + inName);
const n = buf.length;

let cap = 1310720;
let out = Buffer.allocUnsafe(cap);
let o = 0;

const T = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) T[48 + i] = i;
for (let i = 0; i < 26; i++) { T[65 + i] = 10 + i; T[97 + i] = 10 + i; }

let pos = 0;            // non-space characters seen on this line
let cc0 = 88, cc1 = 88; // 'X', 'X' until two leading letters prove otherwise
let v0 = 0, v1 = 0, d2 = 0, d3 = 0; // head values
let rem = 0;            // body number, reduced mod 97 past 1e7
let bad = 0;            // pattern broken somewhere on this line

for (let i = 0; i < n; i++) {
  const b = buf[i];
  if (b > 32) {
    const v = T[b];
    if (pos >= 4) {
      if (v < 0) bad = 1;
      else if (!bad) {
        if (v < 10) {
          const v2 = T[buf[i + 1]];
          if (v2 >= 0 && v2 < 10) {
            rem = rem * 100 + v * 10 + v2;
            if (rem > 1e7) rem %= 97;
            pos += 2; i++;
            continue;
          }
          rem = rem * 10 + v;
        } else {
          rem = rem * 100 + v;
        }
        if (rem > 1e7) rem %= 97;
      }
    } else if (pos === 0) {
      cc0 = b & 223; v0 = v;
      if (v < 10) bad = 1;
    } else if (pos === 1) {
      cc1 = b & 223; v1 = v;
      if (v < 10) bad = 1;
    } else if (pos === 2) {
      d2 = v;
      if (v < 0 || v > 9) bad = 1;
    } else {
      d3 = v;
      if (v < 0 || v > 9) bad = 1;
    }
    pos++;
  } else if (b === 10) {
    if (o + 11 > cap) {
      const nb = Buffer.allocUnsafe(cap * 2);
      out.copy(nb, 0, 0, o); out = nb; cap *= 2;
    }
    if (!bad && pos >= 15 && pos <= 34 &&
        (rem * 27 + v0 * 10000 + v1 * 100 + d2 * 10 + d3) % 97 === 1) {
      out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
      out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73;
      out[o + 7] = 68; out[o + 8] = 10;
      o += 9;
    } else if (pos >= 2 && v0 >= 10 && v1 >= 10) {
      out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
      out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
      out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
      o += 11;
    } else {
      out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
      out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
      out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
      o += 11;
    }
    pos = 0; rem = 0; bad = 0; cc0 = 88; cc1 = 88; v0 = 0; v1 = 0;
  } else if (b !== 32) {
    // A control character (never in the tests, which hold only spaces):
    // it counts as a character and never matches the pattern.
    if (pos === 0) v0 = -1;
    else if (pos === 1) v1 = -1;
    bad = 1;
    pos++;
  }
  // b === 32: spaces are stripped, nothing to do.
}

// A final line with no trailing LF (the tests always end with one).
if (n > 0 && buf[n - 1] !== 10) {
  if (o + 11 > cap) {
    const nb = Buffer.allocUnsafe(cap * 2);
    out.copy(nb, 0, 0, o); out = nb; cap *= 2;
  }
  if (!bad && pos >= 15 && pos <= 34 &&
      (rem * 27 + v0 * 10000 + v1 * 100 + d2 * 10 + d3) % 97 === 1) {
    out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73;
    out[o + 7] = 68; out[o + 8] = 10;
    o += 9;
  } else if (pos >= 2 && v0 >= 10 && v1 >= 10) {
    out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  } else {
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
}

fs.writeFileSync(outDir + '/' + inName.replace(/\.in$/, '.out'), out.subarray(0, o));
