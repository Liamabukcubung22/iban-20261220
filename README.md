# iban-20261220

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Liamabukcubung22/iban-20261220/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Liamabukcubung22/iban-20261220/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Fastest bulk IBAN checksum validator in Node: one candidate IBAN per input
line, `<CC> VALID` / `<CC> INVALID` (or `XX INVALID`) per output line,
ISO 13616 mod-97, length 15–34, no country table.

Single pass over the input buffer: spaces skipped, `a-z` upper-cased in
place via a 256-entry byte table, the rearranged number accumulated in
chunks and reduced mod 97 only when the accumulator grows large, and the
answer written into a preallocated output buffer. No strings, no BigInt,
no regular expressions in the hot loop.

## Run it

```sh
node main.ts
```

The program reads the single file in `/input` (`<id>.in`) and writes one
answer line per input line to `/output/<id>.out`.
