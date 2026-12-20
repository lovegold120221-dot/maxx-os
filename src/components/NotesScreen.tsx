import { useState } from 'react';
import {
  forgetAllFacts,
  forgetFact,
  getMemoryEnabled,
  rememberFact,
  setMemoryEnabled,
} from '../core/memoryStore';
import type { Fact } from '../core/types';
import { Note, ScreenHeader, Section, SwitchRow } from './Parts';

export function NotesScreen({
  facts,
  onFactsChange,
  onBack,
}: {
  facts: Fact[];
  onFactsChange: (facts: Fact[]) => void;
  onBack: () => void;
}) {
  const [enabled, setEnabled] = useState(getMemoryEnabled);
  const [draft, setDraft] = useState('');
  const [refused, setRefused] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = () => {
    const ok = rememberFact(draft);
    if (!ok) {
      setRefused(true);
      return;
    }
    setDraft('');
    setRefused(false);
    try {
      const next = JSON.parse(localStorage.getItem('maxos_memory_facts') ?? '[]');
      onFactsChange(next);
    } catch {
      // ignore
    }
  };

  const handleDelete = (id: number) => {
    forgetFact(id);
    onFactsChange(facts.filter((f) => f.id !== id));
  };

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Max remembers" onBack={onBack} />
      <Note>
        Max saves a note only when you say &quot;remember that…&quot; or type one here. Notes stay
        locally in your browser and are shared with your assistant when a conversation starts.
      </Note>

      <Section title="Add a note">
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setRefused(false);
          }}
          placeholder="Kim is my wife"
          className={`w-full rounded-xl bg-[#0B0C0E] border px-3.5 py-2.5 text-[15px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none ${
            refused ? 'border-[#FF8A8A]' : 'border-[#F3EFE9]/15 focus:border-[#FF8A3D]'
          }`}
        />
        {refused && (
          <p className="text-[13px] text-[#FF8A8A]">
            That looks like a password, code, card or account number. Max never keeps those.
          </p>
        )}
        <button
          type="button"
          disabled={!draft.trim()}
          onClick={handleSave}
          className="px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold disabled:opacity-40 cursor-pointer"
        >
          Save note
        </button>
      </Section>

      <Section title="Notes">
        <SwitchRow
          title="Use notes in conversations"
          checked={enabled}
          onChange={(on) => {
            setMemoryEnabled(on);
            setEnabled(on);
          }}
        />
        {facts.length === 0 ? (
          <Note>Nothing yet.</Note>
        ) : (
          <div className="space-y-2 pt-1">
            {[...facts].reverse().map((n) => (
              <div
                key={n.id}
                className="flex items-start gap-3 py-2 border-b border-[#F3EFE9]/10 last:border-0 min-w-0"
              >
                <span className="flex-1 min-w-0 text-[15px] text-[#F3EFE9] break-words [overflow-wrap:anywhere]">
                  {n.text}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="shrink-0 text-[13px] text-[#FF8A8A] hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
        {facts.length > 20 && <Note>A conversation starts with your 20 newest notes.</Note>}
        {facts.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-[13px] font-medium text-[#FF8A8A] hover:underline cursor-pointer"
          >
            Delete all notes
          </button>
        )}
      </Section>

      {confirmClear && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="max-menu max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold">Delete all notes?</h3>
            <Note>This can&apos;t be undone.</Note>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2 text-[14px] text-[#B0AAA2] cursor-pointer"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={() => {
                  forgetAllFacts();
                  onFactsChange([]);
                  setConfirmClear(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#FF8A8A] text-[#0B0C0E] text-[14px] font-semibold cursor-pointer"
              >
                Delete all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
