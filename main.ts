// Fastest Nested JSON Flattener to Dotted CSV (Node 22, standard library only).
// Reads the single /input/<id>.in file (JSON array of row objects), flattens
// nested plain objects into dotted column names, and writes /output/<id>.out
// as CSV: columns are every flattened name from every row, unique, in
// JavaScript default sort() order; rows keep input order; LF ends every line.
// Falls back to stdin/stdout only when /input has no .in file (local testing).

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NEEDS_QUOTE = /[,"\n\r]/;

function escapeField(s: string): string {
  return NEEDS_QUOTE.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// Conversion state, filled by flatten() below. Cells live in two flat
// parallel arrays (column discovery id + already-escaped text) with a start
// offset per row, so no per-cell or per-row objects are allocated. Column
// names are interned once in a Map (safe for "__proto__"/"constructor" keys,
// and a dotted key and a nested path intern to the same column).
const colId = new Map<string, number>();
const colNames: string[] = [];
const cellIds: number[] = [];
const cellTexts: string[] = [];

function flatten(obj: Record<string, unknown>, prefix: string): void {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const v = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    const t = typeof v;
    let text: string;
    if (t === 'string') {
      text = escapeField(v as string);
    } else if (t === 'number') {
      // String(number) matches JSON.stringify(number) for finite values
      // (1e+21, 1e-7, -0 -> "0"); overflow such as 1e999 parses to
      // Infinity, whose JSON.stringify form is "null".
      text = Number.isFinite(v as number) ? String(v) : 'null';
    } else if (t === 'object') {
      if (v === null) {
        text = ''; // null: empty cell, but the column still exists
      } else if (Array.isArray(v)) {
        // Arrays are leaf values: compact JSON, contents not flattened.
        text = escapeField(JSON.stringify(v));
      } else {
        // Nested plain object (possibly empty, which names no column).
        flatten(v as Record<string, unknown>, name);
        continue;
      }
    } else {
      text = v ? 'true' : 'false';
    }
    let id = colId.get(name);
    if (id === undefined) {
      id = colNames.length;
      colId.set(name, id);
      colNames.push(name);
    }
    cellIds.push(id);
    cellTexts.push(text);
  }
}

function convert(input: string): string {
  const rows = JSON.parse(input) as Record<string, unknown>[];
  const rowStart = new Int32Array(rows.length + 1);
  for (let r = 0; r < rows.length; r++) {
    rowStart[r] = cellIds.length;
    flatten(rows[r], '');
  }
  rowStart[rows.length] = cellIds.length;

  // Default sort(): UTF-16 code-unit order over the whole column name.
  const columns = colNames.slice().sort();
  const remap = new Int32Array(colNames.length); // discovery id -> position
  for (let i = 0; i < columns.length; i++) {
    remap[colId.get(columns[i]) as number] = i;
  }

  const lines: string[] = new Array(rows.length + 1);
  lines[0] = columns.map(escapeField).join(',');
  // One reusable field array: set this row's cells, join, then clear only
  // those positions. Sparse rows cost one native join, not a fresh fill.
  const fields: string[] = new Array(columns.length).fill('');
  for (let r = 0; r < rows.length; r++) {
    const a = rowStart[r];
    const b = rowStart[r + 1];
    for (let i = a; i < b; i++) fields[remap[cellIds[i]]] = cellTexts[i];
    lines[r + 1] = fields.join(',');
    for (let i = a; i < b; i++) fields[remap[cellIds[i]]] = '';
  }
  return lines.join('\n') + '\n';
}

let inName: string | null = null;
try {
  const names = readdirSync('/input');
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith('.in')) {
      inName = names[i];
      break;
    }
  }
} catch {
  inName = null;
}

if (inName !== null) {
  const out = convert(readFileSync('/input/' + inName, 'utf8'));
  const outPath = '/output/' + inName.slice(0, -3) + '.out';
  try {
    writeFileSync(outPath, out);
  } catch {
    mkdirSync('/output', { recursive: true });
    writeFileSync(outPath, out);
  }
} else {
  process.stdout.write(convert(readFileSync(0, 'utf8')));
}
