import { useState, type FormEvent } from 'react';
import { ExternalLink, History, Plus, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { isSensitiveUrl, normalizeAddress } from '../core/sensitiveDomains';
import type { HistoryEntry } from '../core/types';

interface Tab {
  id: string;
  url: string;
  title: string;
}

const HISTORY_KEY = 'maxos_browser_history';

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(list: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore
  }
}

export function BrowserScreen({
  startUrl = 'https://duckduckgo.com',
  onClose,
}: {
  startUrl?: string;
  onClose: () => void;
}) {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: 't1', url: startUrl, title: 'DuckDuckGo' },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [address, setAddress] = useState(startUrl);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [reloadKey, setReloadKey] = useState(0);

  const activeTab = tabs[activeIdx] ?? tabs[0];
  const sensitive = isSensitiveUrl(activeTab.url);

  const navigate = (rawInput: string) => {
    const url = normalizeAddress(rawInput);
    setAddress(url);
    const title = (() => {
      try {
        return new URL(url).hostname;
      } catch {
        return url.slice(0, 22);
      }
    })();
    setTabs((prev) =>
      prev.map((t, i) => (i === activeIdx ? { ...t, url, title } : t))
    );
    const nextHist: HistoryEntry[] = [
      { url, title, timestamp: Date.now() },
      ...history.filter((h) => h.url !== url),
    ].slice(0, 50);
    setHistory(nextHist);
    saveHistory(nextHist);
    setShowHistory(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigate(address);
  };

  const newTab = () => {
    if (tabs.length >= 5) return;
    const t: Tab = { id: `t_${Date.now()}`, url: 'https://duckduckgo.com', title: 'New tab' };
    setTabs((prev) => [...prev, t]);
    setActiveIdx(tabs.length);
    setAddress(t.url);
  };

  const closeTab = (idx: number) => {
    if (tabs.length <= 1) return;
    const next = tabs.filter((_, i) => i !== idx);
    setTabs(next);
    const nextIdx = Math.min(activeIdx, next.length - 1);
    setActiveIdx(nextIdx);
    setAddress(next[nextIdx].url);
  };

  return (
    <div className="h-screen flex flex-col bg-[#0B0C0E] text-[#F3EFE9]">
      {/* Tab Strip */}
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-1.5 bg-[#15171B] overflow-x-auto">
        {tabs.map((t, i) => {
          const isActive = i === activeIdx;
          return (
            <div
              key={t.id}
              onClick={() => {
                setActiveIdx(i);
                setAddress(t.url);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12px] cursor-pointer shrink-0 max-w-[180px] ${
                isActive ? 'bg-[#1C1F24] text-[#F3EFE9] border border-[#FF8A3D]/40' : 'text-[#B0AAA2] hover:bg-[#1C1F24]/60'
              }`}
            >
              <span className="truncate">{t.title || 'New tab'}</span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  aria-label="Close tab"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(i);
                  }}
                  className="hover:text-[#FF8A8A] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
        {tabs.length < 5 && (
          <button
            type="button"
            onClick={newTab}
            aria-label="New tab"
            className="p-1.5 rounded-lg text-[#B0AAA2] hover:bg-[#1C1F24] hover:text-[#F3EFE9] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Address & Actions */}
      <div className="flex items-center gap-2 px-3 py-2 bg-[#15171B] border-b border-[#F3EFE9]/10 min-w-0">
        <form onSubmit={handleSubmit} className="flex-1 min-w-0 flex items-center gap-2">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address or search"
            className="flex-1 min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3.5 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none focus:border-[#FF8A3D]"
          />
          <button
            type="submit"
            className="shrink-0 px-3.5 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[13px] font-semibold cursor-pointer"
          >
            Go
          </button>
        </form>
        <button
          type="button"
          aria-label="Reload"
          onClick={() => setReloadKey((k) => k + 1)}
          className="shrink-0 p-2 rounded-xl text-[#B0AAA2] hover:bg-[#1C1F24] cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="History"
          onClick={() => setShowHistory((v) => !v)}
          className={`shrink-0 p-2 rounded-xl cursor-pointer ${
            showHistory ? 'bg-[#1C1F24] text-[#FF8A3D]' : 'text-[#B0AAA2] hover:bg-[#1C1F24]'
          }`}
        >
          <History className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 px-3 py-2 rounded-xl text-[13px] text-[#B0AAA2] hover:bg-[#1C1F24] hover:text-[#F3EFE9] cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Sensitive Site Privacy Banner */}
      {sensitive && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#3A1F25] border-b border-[#FF8A8A]/30 text-[13px] text-[#FF8A8A]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Private site — Max won&apos;t read or act on this page.
        </div>
      )}

      {/* Viewport */}
      <div className="flex-1 relative min-h-0">
        {showHistory ? (
          <div className="h-full overflow-y-auto p-5 max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Browser history</h2>
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  saveHistory([]);
                }}
                className="text-[13px] text-[#FF8A8A] hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
            {history.length === 0 ? (
              <p className="text-[14px] text-[#B0AAA2]">No history yet.</p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <button
                    key={`${h.url}_${h.timestamp}`}
                    type="button"
                    onClick={() => navigate(h.url)}
                    className="w-full text-left p-3 rounded-xl bg-[#15171B] border border-[#F3EFE9]/10 hover:border-[#FF8A3D]/50 cursor-pointer overflow-hidden min-w-0"
                  >
                    <div className="text-[14px] text-[#F3EFE9] truncate">{h.title}</div>
                    <div className="text-[12px] text-[#8C867F] truncate">{h.url}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <iframe
              key={`${activeTab.id}_${reloadKey}_${activeTab.url}`}
              src={activeTab.url}
              title={activeTab.title}
              sandbox="allow-scripts allow-same-origin allow-forms"
              className="flex-1 w-full border-0 bg-[#15171B]"
            />
            <div className="px-4 py-2 bg-[#15171B] border-t border-[#F3EFE9]/10 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#8C867F]">
              <span className="min-w-0 break-words">Some sites block embedded frames for security.</span>
              <a
                href={activeTab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 text-[#FF8A3D] hover:underline"
              >
                Open externally
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
