import type { VaultEntry } from './types';

const HEADERS: Record<string, keyof Omit<VaultEntry, 'id'>> = {
  name: 'label',
  title: 'label',
  url: 'appOrSite',
  site: 'appOrSite',
  username: 'username',
  user: 'username',
  email: 'username',
  password: 'secret',
  note: 'note',
};

const REQUIRED: Array<keyof Omit<VaultEntry, 'id'>> = ['appOrSite', 'username', 'secret'];

export interface VaultImportResult {
  entries: VaultEntry[];
  duplicates: number;
  skipped: number;
}

/** RFC-4180 CSV parser matching VaultImporter.kt. Never logged or sent to any model. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && i + 1 < text.length && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseVaultCsv(csv: string): VaultImportResult {
  const rows = parseCsv(csv);
  if (rows.length === 0) return { entries: [], duplicates: 0, skipped: 0 };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const mapped: Array<{ idx: number; key: keyof Omit<VaultEntry, 'id'> }> = [];
  header.forEach((h, idx) => {
    const k = HEADERS[h];
    if (k) mapped.push({ idx, key: k });
  });
  const presentKeys = new Set(mapped.map((m) => m.key));
  if (!REQUIRED.every((req) => presentKeys.has(req))) {
    return { entries: [], duplicates: 0, skipped: Math.max(0, rows.length - 1) };
  }
  const seen = new Set<string>();
  const entries: VaultEntry[] = [];
  let duplicates = 0;
  let skipped = 0;

  rows.slice(1).forEach((row, rIdx) => {
    const fields: Partial<Record<keyof Omit<VaultEntry, 'id'>, string>> = {};
    mapped.forEach(({ idx, key }) => {
      if (idx < row.length) fields[key] = row[idx];
    });
    const site = (fields.appOrSite ?? '').trim();
    const username = (fields.username ?? '').trim();
    const secret = fields.secret ?? '';
    const label = (fields.label ?? '').trim() || site;
    if (!site || !username || !secret) {
      skipped++;
      return;
    }
    const sig = `${site}|${username}`;
    if (seen.has(sig)) {
      duplicates++;
      return;
    }
    seen.add(sig);
    entries.push({
      id: `v_${Date.now()}_${rIdx}`,
      label,
      username,
      appOrSite: site,
      secret,
      note: fields.note?.trim() || undefined,
    });
  });

  return { entries, duplicates, skipped };
}

const VAULT_STORAGE_KEY = 'maxos_vault_entries';

export function loadVaultEntries(): VaultEntry[] {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVaultEntries(entries: VaultEntry[]): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}
