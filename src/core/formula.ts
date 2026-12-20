export type CellValue =
  | { kind: 'num'; v: number }
  | { kind: 'text'; s: string }
  | { kind: 'bool'; b: boolean }
  | { kind: 'err'; code: string }
  | { kind: 'empty' };

export interface CellRef {
  col: number;
  row: number;
}

export function parseCellRef(ref: string): CellRef | null {
  const m = /^\$?([A-Za-z]{1,3})\$?([1-9][0-9]{0,5})$/.exec(ref.trim());
  if (!m) return null;
  const letters = m[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return { col: col - 1, row: parseInt(m[2], 10) - 1 };
}

export function cellKey(col: number, row: number): string {
  let s = '';
  let n = col + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return `${s}${row + 1}`;
}

export interface SheetDataInput {
  name: string;
  cells: Record<string, { raw: string; format?: string } | string>;
  widths?: Record<string, number>;
}

interface Token {
  kind: 'n' | 's' | 'r' | 'f' | 'b' | 'o' | '(' | ')' | ',';
  text: string;
}

type Node =
  | { type: 'lit'; value: CellValue }
  | { type: 'ref'; sheet: string | null; ref: CellRef }
  | { type: 'area'; sheet: string | null; from: CellRef; to: CellRef }
  | { type: 'unary'; op: '-' | '+'; arg: Node }
  | { type: 'bin'; op: string; left: Node; right: Node }
  | { type: 'call'; name: string; args: Node[] };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && i + 1 < src.length && /[0-9]/.test(src[i + 1]))) {
      const start = i;
      while (i < src.length && /[0-9.]/.test(src[i])) i++;
      if (i < src.length && (src[i] === 'e' || src[i] === 'E')) {
        const save = i;
        i++;
        if (i < src.length && (src[i] === '+' || src[i] === '-')) i++;
        if (i < src.length && /[0-9]/.test(src[i])) {
          while (i < src.length && /[0-9]/.test(src[i])) i++;
        } else i = save;
      }
      out.push({ kind: 'n', text: src.slice(start, i) });
    } else if (c === '"') {
      let s = '';
      i++;
      while (i < src.length) {
        if (src[i] === '"') {
          if (i + 1 < src.length && src[i + 1] === '"') {
            s += '"';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      out.push({ kind: 's', text: s });
    } else if (c === "'") {
      let s = '';
      i++;
      while (i < src.length && src[i] !== "'") s += src[i++];
      if (src[i + 1] !== '!') throw new Error('#VALUE!');
      i += 2;
      const start = i;
      while (i < src.length && /[A-Za-z0-9$]/.test(src[i])) i++;
      out.push({ kind: 'r', text: `${s}!${src.slice(start, i)}` });
    } else if (/[A-Za-z$_]/.test(c)) {
      const start = i;
      while (i < src.length && /[A-Za-z0-9$_. ]/.test(src[i]) && src[i] !== ' ') i++;
      const w = src.slice(start, i);
      if (src[i] === '!') {
        i++;
        const s2 = i;
        while (i < src.length && /[A-Za-z0-9$]/.test(src[i])) i++;
        out.push({ kind: 'r', text: `${w}!${src.slice(s2, i)}` });
      } else {
        let j = i;
        while (j < src.length && /\s/.test(src[j])) j++;
        if (src[j] === '(') out.push({ kind: 'f', text: w });
        else if (w.toUpperCase() === 'TRUE' || w.toUpperCase() === 'FALSE') out.push({ kind: 'b', text: w.toUpperCase() });
        else if (parseCellRef(w)) out.push({ kind: 'r', text: w });
        else throw new Error('#NAME?');
      }
    } else if (c === '(' || c === ')' || c === ',') {
      out.push({ kind: c, text: c });
      i++;
    } else if (c === '<' || c === '>') {
      const two = src.slice(i, i + 2);
      if (two === '<=' || two === '>=' || two === '<>') {
        out.push({ kind: 'o', text: two });
        i += 2;
      } else {
        out.push({ kind: 'o', text: c });
        i++;
      }
    } else if ('+-*/^&=:'.includes(c)) {
      out.push({ kind: 'o', text: c });
      i++;
    } else {
      throw new Error('#VALUE!');
    }
    if (out.length > 400) throw new Error('#VALUE!');
  }
  return out;
}

function parseFormula(tokens: Token[]): Node {
  let p = 0;
  const peek = () => tokens[p];
  const takeOp = (...ops: string[]) => {
    const t = peek();
    if (t && t.kind === 'o' && ops.includes(t.text)) {
      p++;
      return t.text;
    }
    return null;
  };
  const comparison = (): Node => {
    let left = concat();
    while (true) {
      const o = takeOp('=', '<>', '<', '>', '<=', '>=');
      if (!o) return left;
      left = { type: 'bin', op: o, left, right: concat() };
    }
  };
  const concat = (): Node => {
    let left = additive();
    while (true) {
      const o = takeOp('&');
      if (!o) return left;
      left = { type: 'bin', op: o, left, right: additive() };
    }
  };
  const additive = (): Node => {
    let left = mult();
    while (true) {
      const o = takeOp('+', '-');
      if (!o) return left;
      left = { type: 'bin', op: o, left, right: mult() };
    }
  };
  const mult = (): Node => {
    let left = power();
    while (true) {
      const o = takeOp('*', '/');
      if (!o) return left;
      left = { type: 'bin', op: o, left, right: power() };
    }
  };
  const power = (): Node => {
    const base = unary();
    const o = takeOp('^');
    if (!o) return base;
    return { type: 'bin', op: o, left: base, right: power() };
  };
  const unary = (): Node => {
    const o = takeOp('-', '+');
    if (!o) return primary();
    const arg = unary();
    return o === '-' ? { type: 'unary', op: '-', arg } : arg;
  };
  const parseRef = (text: string): Node => {
    const bang = text.lastIndexOf('!');
    const sheet = bang >= 0 ? text.slice(0, bang) : null;
    const fromStr = bang >= 0 ? text.slice(bang + 1) : text;
    const from = parseCellRef(fromStr);
    if (!from) throw new Error('#REF!');
    if (!takeOp(':')) return { type: 'ref', sheet, ref: from };
    const next = peek();
    if (!next || next.kind !== 'r') throw new Error('#REF!');
    p++;
    const nb = next.text.lastIndexOf('!');
    const to = parseCellRef(nb >= 0 ? next.text.slice(nb + 1) : next.text);
    if (!to) throw new Error('#REF!');
    return { type: 'area', sheet, from, to };
  };
  const primary = (): Node => {
    const k = peek();
    if (!k) throw new Error('#VALUE!');
    p++;
    if (k.kind === 'n') return { type: 'lit', value: { kind: 'num', v: Number(k.text) } };
    if (k.kind === 's') return { type: 'lit', value: { kind: 'text', s: k.text } };
    if (k.kind === 'b') return { type: 'lit', value: { kind: 'bool', b: k.text === 'TRUE' } };
    if (k.kind === 'r') return parseRef(k.text);
    if (k.kind === 'f') {
      if (peek()?.kind !== '(') throw new Error('#VALUE!');
      p++;
      const args: Node[] = [];
      if (peek()?.kind === ')') {
        p++;
        return { type: 'call', name: k.text, args };
      }
      while (true) {
        args.push(comparison());
        const next = peek();
        if (!next) throw new Error('#VALUE!');
        p++;
        if (next.kind === ')') return { type: 'call', name: k.text, args };
        if (next.kind !== ',') throw new Error('#VALUE!');
      }
    }
    if (k.kind === '(') {
      const inner = comparison();
      if (peek()?.kind !== ')') throw new Error('#VALUE!');
      p++;
      return inner;
    }
    throw new Error('#VALUE!');
  };
  const root = comparison();
  if (p !== tokens.length) throw new Error('#VALUE!');
  return root;
}

function asNum(v: CellValue): number | { kind: 'err'; code: string } {
  if (v.kind === 'num') return v.v;
  if (v.kind === 'err') return v;
  if (v.kind === 'bool') return v.b ? 1 : 0;
  if (v.kind === 'empty') return 0;
  const n = Number(v.s.trim());
  return v.s.trim() !== '' && Number.isFinite(n) ? n : { kind: 'err', code: '#VALUE!' };
}

function plainNum(v: number): string {
  if (Math.floor(v) === v && Math.abs(v) < 1e15) return String(Math.trunc(v));
  return Number(v.toFixed(10)).toString();
}

export function formatCellValue(v: CellValue, format?: string): string {
  if (v.kind === 'empty') return '';
  if (v.kind === 'text') return v.s;
  if (v.kind === 'bool') return v.b ? 'TRUE' : 'FALSE';
  if (v.kind === 'err') return v.code;
  if (!format) return plainNum(v.v);
  switch (format) {
    case '0':
      return v.v.toFixed(0);
    case '0.00':
      return v.v.toFixed(2);
    case '#,##0':
      return v.v.toLocaleString('en-US', { maximumFractionDigits: 0 });
    case '#,##0.00':
      return v.v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case '0%':
      return `${(v.v * 100).toFixed(0)}%`;
    case '0.00%':
      return `${(v.v * 100).toFixed(2)}%`;
    case '₱#,##0.00':
      return `${v.v < 0 ? '-' : ''}₱${Math.abs(v.v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    case '$#,##0.00':
      return `${v.v < 0 ? '-' : ''}$${Math.abs(v.v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    default:
      return plainNum(v.v);
  }
}

function literalValue(raw: string): CellValue {
  const t = raw.trim();
  if (!t) return { kind: 'empty' };
  const n = Number(t);
  if (Number.isFinite(n) && !/[fd]$/i.test(t)) return { kind: 'num', v: n };
  if (t.toUpperCase() === 'TRUE') return { kind: 'bool', b: true };
  if (t.toUpperCase() === 'FALSE') return { kind: 'bool', b: false };
  return { kind: 'text', s: raw };
}

/** Evaluates all formulas in a workbook and returns rendered Studio sheet spec JSON. */
export function evaluateWorkbook(sheets: SheetDataInput[]) {
  const cache = new Map<string, CellValue>();
  const busy = new Set<string>();

  const sheetIndex = (name: string) =>
    sheets.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());

  const rawAt = (sIdx: number, key: string): string | undefined => {
    const entry = sheets[sIdx]?.cells[key];
    if (entry === undefined) return undefined;
    return typeof entry === 'string' ? entry : entry.raw;
  };

  const getValue = (sIdx: number, key: string): CellValue => {
    const ck = `${sIdx}!${key}`;
    const hit = cache.get(ck);
    if (hit) return hit;
    if (busy.has(ck)) return { kind: 'err', code: '#REF!' };
    const raw = rawAt(sIdx, key);
    busy.add(ck);
    let val: CellValue;
    try {
      if (raw === undefined) val = { kind: 'empty' };
      else if (raw.startsWith('=') && raw.length > 1) val = evalBody(sIdx, raw.slice(1));
      else val = literalValue(raw);
    } catch (err) {
      val = { kind: 'err', code: err instanceof Error && err.message.startsWith('#') ? err.message : '#VALUE!' };
    } finally {
      busy.delete(ck);
    }
    cache.set(ck, val);
    return val;
  };

  const evalNode = (sIdx: number, node: Node): CellValue | CellValue[] => {
    if (node.type === 'lit') return node.value;
    if (node.type === 'ref') {
      const target = node.sheet ? sheetIndex(node.sheet) : sIdx;
      if (target < 0) return { kind: 'err', code: '#REF!' };
      return getValue(target, cellKey(node.ref.col, node.ref.row));
    }
    if (node.type === 'area') {
      const target = node.sheet ? sheetIndex(node.sheet) : sIdx;
      if (target < 0) return { kind: 'err', code: '#REF!' };
      const out: CellValue[] = [];
      for (let r = Math.min(node.from.row, node.to.row); r <= Math.max(node.from.row, node.to.row); r++) {
        for (let c = Math.min(node.from.col, node.to.col); c <= Math.max(node.from.col, node.to.col); c++) {
          out.push(getValue(target, cellKey(c, r)));
        }
      }
      return out;
    }
    if (node.type === 'unary') {
      const v = scalar(sIdx, node.arg);
      const n = asNum(v);
      return typeof n === 'number' ? { kind: 'num', v: -n } : n;
    }
    if (node.type === 'bin') {
      const a = scalar(sIdx, node.left);
      const b = scalar(sIdx, node.right);
      if (a.kind === 'err') return a;
      if (b.kind === 'err') return b;
      if (node.op === '&') {
        const str = (x: CellValue) => (x.kind === 'num' ? plainNum(x.v) : x.kind === 'text' ? x.s : x.kind === 'bool' ? (x.b ? 'TRUE' : 'FALSE') : '');
        return { kind: 'text', s: str(a) + str(b) };
      }
      if (['=', '<>', '<', '>', '<=', '>='].includes(node.op)) {
        const cmp = (() => {
          if (a.kind === 'text' && b.kind === 'text') return a.s.toLowerCase().localeCompare(b.s.toLowerCase());
          const na = asNum(a);
          const nb = asNum(b);
          if (typeof na === 'number' && typeof nb === 'number') return na - nb;
          return 0;
        })();
        return {
          kind: 'bool',
          b:
            node.op === '=' ? cmp === 0 :
            node.op === '<>' ? cmp !== 0 :
            node.op === '<' ? cmp < 0 :
            node.op === '>' ? cmp > 0 :
            node.op === '<=' ? cmp <= 0 :
            cmp >= 0,
        };
      }
      const x = asNum(a);
      const y = asNum(b);
      if (typeof x !== 'number') return x;
      if (typeof y !== 'number') return y;
      if (node.op === '/' && y === 0) return { kind: 'err', code: '#DIV/0!' };
      const res =
        node.op === '+' ? x + y :
        node.op === '-' ? x - y :
        node.op === '*' ? x * y :
        node.op === '/' ? x / y :
        Math.pow(x, y);
      return Number.isFinite(res) ? { kind: 'num', v: res } : { kind: 'err', code: '#NUM!' };
    }
    const fn = node.name.toUpperCase();
    if (['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT'].includes(fn)) {
      const nums: number[] = [];
      for (const arg of node.args) {
        const res = evalNode(sIdx, arg);
        const list = Array.isArray(res) ? res : [res];
        for (const item of list) {
          if (item.kind === 'err') {
            if (fn !== 'COUNT') return item;
          } else if (item.kind === 'num') {
            nums.push(item.v);
          } else if (!Array.isArray(res) && item.kind === 'bool') {
            nums.push(item.b ? 1 : 0);
          } else if (!Array.isArray(res) && item.kind === 'text') {
            const p = Number(item.s.trim());
            if (item.s.trim() && Number.isFinite(p)) nums.push(p);
            else if (fn !== 'COUNT') return { kind: 'err', code: '#VALUE!' };
          }
        }
      }
      if (fn === 'SUM') return { kind: 'num', v: nums.reduce((a, b) => a + b, 0) };
      if (fn === 'COUNT') return { kind: 'num', v: nums.length };
      if (fn === 'AVERAGE') return nums.length === 0 ? { kind: 'err', code: '#DIV/0!' } : { kind: 'num', v: nums.reduce((a, b) => a + b, 0) / nums.length };
      if (fn === 'MIN') return { kind: 'num', v: nums.length ? Math.min(...nums) : 0 };
      return { kind: 'num', v: nums.length ? Math.max(...nums) : 0 };
    }
    if (fn === 'IF') {
      if (node.args.length < 2 || node.args.length > 3) return { kind: 'err', code: '#VALUE!' };
      const c = scalar(sIdx, node.args[0]);
      if (c.kind === 'err') return c;
      const truth = c.kind === 'bool' ? c.b : c.kind === 'num' ? c.v !== 0 : false;
      if (truth) {
        const r = scalar(sIdx, node.args[1]);
        return r.kind === 'empty' ? { kind: 'num', v: 0 } : r;
      }
      if (node.args.length === 3) {
        const r = scalar(sIdx, node.args[2]);
        return r.kind === 'empty' ? { kind: 'num', v: 0 } : r;
      }
      return { kind: 'bool', b: false };
    }
    if (fn === 'ROUND') {
      if (node.args.length < 1 || node.args.length > 2) return { kind: 'err', code: '#VALUE!' };
      const x = asNum(scalar(sIdx, node.args[0]));
      const d = node.args.length === 2 ? asNum(scalar(sIdx, node.args[1])) : 0;
      if (typeof x !== 'number') return x;
      if (typeof d !== 'number') return d;
      const f = Math.pow(10, Math.trunc(d));
      return { kind: 'num', v: Math.round(x * f) / f };
    }
    return { kind: 'err', code: '#NAME?' };
  };

  const scalar = (sIdx: number, node: Node): CellValue => {
    const r = evalNode(sIdx, node);
    return Array.isArray(r) ? { kind: 'err', code: '#VALUE!' } : r;
  };

  const evalBody = (sIdx: number, body: string): CellValue => {
    const node = parseFormula(tokenize(body));
    const r = scalar(sIdx, node);
    return r.kind === 'empty' ? { kind: 'num', v: 0 } : r;
  };

  return {
    sheets: sheets.map((s, sIdx) => {
      const cells: Record<string, { raw: string; show: string; num: boolean }> = {};
      Object.entries(s.cells).forEach(([ref, entry]) => {
        const raw = typeof entry === 'string' ? entry : entry.raw;
        const format = typeof entry === 'string' ? undefined : entry.format;
        const val = getValue(sIdx, ref);
        cells[ref] = {
          raw,
          show: formatCellValue(val, format),
          num: val.kind === 'num',
        };
      });
      return {
        name: s.name,
        widths: s.widths ?? {},
        cells,
      };
    }),
  };
}
