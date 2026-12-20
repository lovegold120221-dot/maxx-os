import { useState, type ChangeEvent } from 'react';
import { Eye, EyeOff, Trash2, Upload } from 'lucide-react';
import { loadVaultEntries, parseVaultCsv, saveVaultEntries } from '../core/vaultImporter';
import type { VaultEntry } from '../core/types';
import { Note, ScreenHeader, Section } from './Parts';

export function VaultScreen({ onBack }: { onBack: () => void }) {
  const [entries, setEntries] = useState<VaultEntry[]>(loadVaultEntries);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [site, setSite] = useState('');
  const [username, setUsername] = useState('');
  const [secret, setSecret] = useState('');

  const persist = (next: VaultEntry[]) => {
    setEntries(next);
    saveVaultEntries(next);
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = parseVaultCsv(reader.result);
        persist([...entries, ...res.entries]);
        setImportMsg(
          `Imported ${res.entries.length} entries (${res.duplicates} duplicates, ${res.skipped} skipped). Delete the CSV after importing.`
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAdd = () => {
    if (!site.trim() || !username.trim() || !secret) return;
    persist([
      ...entries,
      {
        id: `v_${Date.now()}`,
        label: label.trim() || site.trim(),
        appOrSite: site.trim(),
        username: username.trim(),
        secret,
      },
    ]);
    setLabel('');
    setSite('');
    setUsername('');
    setSecret('');
  };

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Max Vault" onBack={onBack} />
      <Note>
        Saved passwords stay locally in your browser. Max never says them or sends them to a model.
      </Note>

      <Section title="Import password CSV">
        <Note>
          Supports Chrome, Bitwarden, 1Password, LastPass, or Samsung Pass CSV exports. Delete the
          CSV after importing; anyone who opens it can read every password.
        </Note>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#F3EFE9]/20 text-[13px] font-medium text-[#F3EFE9] hover:bg-[#1C1F24] cursor-pointer">
          <Upload className="w-4 h-4 text-[#FF8A3D]" />
          Choose CSV file
          <input type="file" accept=".csv,text/csv" onChange={handleImport} className="hidden" />
        </label>
        {importMsg && <Note className="text-[#FFC48A]">{importMsg}</Note>}
      </Section>

      <Section title="Add entry">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            placeholder="Label (optional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F]"
          />
          <input
            type="text"
            placeholder="Site or app"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            className="w-full min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F]"
          />
          <input
            type="text"
            placeholder="Username or email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F]"
          />
          <input
            type="password"
            placeholder="Password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="w-full min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F]"
          />
        </div>
        <button
          type="button"
          disabled={!site.trim() || !username.trim() || !secret}
          onClick={handleAdd}
          className="px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[13px] font-semibold disabled:opacity-40 cursor-pointer"
        >
          Save entry
        </button>
      </Section>

      <Section title={`Saved (${entries.length})`}>
        {entries.length === 0 ? (
          <Note>No saved passwords yet.</Note>
        ) : (
          <div className="space-y-2">
            {entries.map((item) => {
              const shown = revealedId === item.id;
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#0B0C0E]/60 border border-[#F3EFE9]/10 flex items-center gap-3 overflow-hidden min-w-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-semibold text-[#F3EFE9] truncate">
                      {item.label}
                    </div>
                    <div className="text-[12px] text-[#B0AAA2] truncate">
                      {item.username} · {item.appOrSite}
                    </div>
                    <div className="text-[12px] font-mono-code text-[#FFC48A] mt-0.5 break-all">
                      {shown ? item.secret : '••••••••••••'}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={shown ? 'Hide password' : 'Reveal password'}
                    onClick={() => setRevealedId(shown ? null : item.id)}
                    className="shrink-0 p-2 rounded-lg text-[#B0AAA2] hover:bg-[#1C1F24] cursor-pointer"
                  >
                    {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.label}`}
                    onClick={() => persist(entries.filter((e) => e.id !== item.id))}
                    className="shrink-0 p-2 rounded-lg text-[#FF8A8A] hover:bg-[#1C1F24] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}
