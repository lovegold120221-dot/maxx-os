import type { CapabilityRecord, GapStatus } from './types';

const STORAGE_KEY = 'maxos_capability_records';

export function loadCapabilities(): CapabilityRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCapabilities(records: CapabilityRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
}

export function recordGap(title: string, category: string, note?: string): void {
  const list = loadCapabilities();
  const existing = list.find((r) => r.title.toLowerCase() === title.toLowerCase());
  if (existing) {
    existing.occurrenceCount += 1;
    existing.lastDetectedAt = Date.now();
    if (note) existing.notes.push(note);
    saveCapabilities(list);
    return;
  }
  const nextNum = list.length + 1;
  list.push({
    id: `GAP-${String(nextNum).padStart(3, '0')}`,
    title,
    category,
    status: 'OPEN',
    occurrenceCount: 1,
    lastDetectedAt: Date.now(),
    notes: note ? [note] : [],
  });
  saveCapabilities(list);
}

export function formatCapabilityReport(records: CapabilityRecord[]): string {
  const lines: string[] = [
    'MAX Capability Observer Report',
    `Generated: ${new Date().toISOString()}`,
    `Total records: ${records.length}`,
    '',
  ];
  if (records.length === 0) {
    lines.push('No capability gaps recorded yet.');
    return lines.join('\n');
  }
  for (const r of records) {
    lines.push(`[${r.id}] ${r.title}`);
    lines.push(`  Category: ${r.category} | Status: ${r.status} | Seen: ${r.occurrenceCount}x`);
    lines.push(`  Last: ${new Date(r.lastDetectedAt).toISOString()}`);
    if (r.notes.length > 0) {
      r.notes.forEach((n) => lines.push(`  - ${n}`));
    }
    lines.push('');
  }
  return lines.join('\n');
}

export const ALL_GAP_STATUSES: GapStatus[] = [
  'OPEN',
  'INVESTIGATING',
  'PLANNED',
  'IN_PROGRESS',
  'RESOLVED',
  'VERIFIED',
  'DISMISSED',
];
