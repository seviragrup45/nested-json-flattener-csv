# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/seviragrup45/nested-json-flattener-csv/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/seviragrup45/nested-json-flattener-csv/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

Entry for seviragrup45/nested-json-flattener-csv. `main.ts` (Node.js 22,
standard library only) reads the single `/input/<id>.in` file — a JSON array
of row objects — flattens nested plain objects into dotted column names, and
writes a deterministic CSV table to `/output/<id>.out`. With no `/input` file
it falls back to stdin/stdout for local testing.

## How it works

- Nested objects flatten with `.`-joined keys to any depth; a dotted key and
  the same nested path are one column. Arrays stay leaf values as compact
  `JSON.stringify` text, `null` and missing fields are empty cells, and an
  empty object names no column.
- Column names are interned once in a `Map` (safe for `__proto__` and
  `constructor` keys), and cells live in two flat parallel arrays (column id
  plus already-escaped text) with a start offset per row, so no per-cell or
  per-row objects are allocated.
- Columns are sorted with JavaScript's default `sort()` (UTF-16 code units),
  rows keep input order, and one reusable field array is set, joined, and
  cleared per row.
- A field is quoted only when it holds a comma, a double quote, LF, or CR,
  with inner quotes doubled; every line ends with LF, header included.

## Local test

```sh
printf '[{"id":1,"user":{"name":"Ada","age":30}},{"id":2,"user":{"name":"Bob, Jr."},"active":true}]' | node main.ts
# active,id,user.age,user.name
# ,1,30,Ada
# true,2,,"Bob, Jr."
```
