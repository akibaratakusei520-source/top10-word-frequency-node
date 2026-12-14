# top10-word-frequency-node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/akibaratakusei520-source/top10-word-frequency-node/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/akibaratakusei520-source/top10-word-frequency-node/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

The ten most frequent words of a text, counted in one pass over the raw
bytes. A custom open-addressing hash table lives in a single `Int32Array`
(stride 6: start, length, count, pack1, pack2, hash). The first twelve
letters of each word are packed exactly, five bits each, into two integers,
so words up to twelve letters are compared exactly with two integer
compares and no string is allocated for them; longer words fold their tail
into a hash and are verified byte by byte (native `Buffer.compare` for very
long words), so a hash collision can never merge two different words — the
word `constructor` and 3,000-letter words sharing a 2,999-letter prefix are
counted correctly. The best ten are kept sorted by count descending, then
word ascending, and only those ten words are turned into strings.

On the public practice case (1.37 MB, 209,644 words, 20,001 distinct) the
counting pass takes roughly 9 ms in-process, versus roughly 50 ms for a
slice-and-`Map` version and 65 ms for `match`/`split` versions measured the
same way.

## Run it

```sh
node main.ts
```

Reads the text from `/input/<id>.in` (the only file there) and writes the
top ten `word count` lines to `/output/<id>.out`. For local runs,
`MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` override those directories.
