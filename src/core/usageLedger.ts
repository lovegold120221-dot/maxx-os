import type { LedgerEntry, UsageStats } from './types';

const LEDGER_KEY = 'maxos_ledger';
const USAGE_KEY = 'maxos_usage';
const MAX_LEDGER = 200;

interface StoredUsage {
  day: string;
  month: string;
  today: UsageStats;
  thisMonth: UsageStats;
}

const emptyUsage = (): UsageStats => ({
  audioInTokens: 0,
  audioOutTokens: 0,
  textInTokens: 0,
  textOutTokens: 0,
  videoInTokens: 0,
  estimatedCostUsd: 0,
});

function dateKeys() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return { day: `${y}-${m}-${d}`, month: `${y}-${m}` };
}

export function loadUsage(): { today: UsageStats; month: UsageStats } {
  const { day, month } = dateKeys();
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (!raw) return { today: emptyUsage(), month: emptyUsage() };
    const parsed: StoredUsage = JSON.parse(raw);
    return {
      today: parsed.day === day ? parsed.today : emptyUsage(),
      month: parsed.month === month ? parsed.thisMonth : emptyUsage(),
    };
  } catch {
    return { today: emptyUsage(), month: emptyUsage() };
  }
}

export function recordUsage(delta: Partial<UsageStats>): void {
  const { day, month } = dateKeys();
  const cur = loadUsage();
  const add = (base: UsageStats): UsageStats => {
    const next: UsageStats = {
      audioInTokens: base.audioInTokens + (delta.audioInTokens ?? 0),
      audioOutTokens: base.audioOutTokens + (delta.audioOutTokens ?? 0),
      textInTokens: base.textInTokens + (delta.textInTokens ?? 0),
      textOutTokens: base.textOutTokens + (delta.textOutTokens ?? 0),
      videoInTokens: base.videoInTokens + (delta.videoInTokens ?? 0),
      estimatedCostUsd: 0,
    };
    // Approximate estimate matching UsageStore order of magnitude
    next.estimatedCostUsd =
      (next.textInTokens * 0.0000003) +
      (next.textOutTokens * 0.0000025) +
      (next.audioInTokens * 0.000001) +
      (next.audioOutTokens * 0.000004) +
      (next.videoInTokens * 0.0000003);
    return next;
  };
  const payload: StoredUsage = {
    day,
    month,
    today: add(cur.today),
    thisMonth: add(cur.month),
  };
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadLedger(): LedgerEntry[] {
  try {
    const raw = localStorage.getItem(LEDGER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Redacts argument values to key + length only, matching Ledger.kt privacy rule. */
export function redactArgs(args: Record<string, unknown>): string {
  return Object.entries(args)
    .map(([k, v]) => {
      const len = typeof v === 'string' ? v.length : JSON.stringify(v ?? '').length;
      return `${k}(${len})`;
    })
    .join(', ');
}

export function recordLedger(
  tool: string,
  args: Record<string, unknown>,
  outcome: LedgerEntry['outcome'],
  durationMs: number
): void {
  const list = loadLedger();
  const entry: LedgerEntry = {
    id: `l_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    tool,
    argSummary: redactArgs(args),
    outcome,
    durationMs: Math.max(0, Math.round(durationMs)),
  };
  try {
    localStorage.setItem(LEDGER_KEY, JSON.stringify([...list, entry].slice(-MAX_LEDGER)));
  } catch {
    // ignore
  }
}

export interface SpeedStat {
  tool: string;
  count: number;
  p50: number;
  p90: number;
}

export function computeSpeedStats(entries: LedgerEntry[]): SpeedStat[] {
  const byTool = new Map<string, number[]>();
  for (const e of entries) {
    const arr = byTool.get(e.tool) ?? [];
    arr.push(e.durationMs);
    byTool.set(e.tool, arr);
  }
  const pct = (sorted: number[], p: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;

  return Array.from(byTool.entries()).map(([tool, times]) => {
    const sorted = [...times].sort((a, b) => a - b);
    return { tool, count: sorted.length, p50: pct(sorted, 0.5), p90: pct(sorted, 0.9) };
  });
}
