import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Image as ImageIcon, Redo2, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { evaluateWorkbook, type SheetDataInput } from '../core/formula';
import { sampleForKind } from '../core/studioSamples';
import type { StudioItem, StudioKind } from '../core/types';

interface StudioWindow extends Window {
  StudioBridge?: {
    onRendered: (kind: string) => void;
    onError: (msg: string) => void;
    onSnapshot: (id: string, b64: string) => void;
    onExport: (id: string, b64: string) => void;
  };
  maxos?: {
    render: (kind: string, json: string, optsJson?: string) => boolean;
    snapshot: (id: string, size: number, mime: string) => boolean;
    exportGlb: (id: string) => boolean;
    skip: () => boolean;
  };
}

const MODES: Array<{ id: StudioKind; label: string }> = [
  { id: 'drawing', label: 'Drawing' },
  { id: '3d', label: '3D' },
  { id: 'doc', label: 'Doc' },
  { id: 'sheet', label: 'Sheet' },
  { id: 'slides', label: 'Slides' },
];

interface StudioScreenProps {
  initialItem?: StudioItem | null;
  initialPrompt?: { kind: StudioKind; prompt: string } | null;
  onConsumeInitialPrompt?: () => void;
  onClose: () => void;
}

export function StudioScreen({
  initialItem,
  initialPrompt,
  onConsumeInitialPrompt,
  onClose,
}: StudioScreenProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const waitingRef = useRef<Map<string, (val: string) => void>>(new Map());

  const [history, setHistory] = useState<StudioItem[]>([initialItem ?? sampleForKind('drawing')]);
  const [cursor, setCursor] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const current = history[cursor] ?? sampleForKind('drawing');

  const pushItem = (item: StudioItem) => {
    setHistory((prev) => [...prev.slice(0, cursor + 1), item].slice(-50));
    setCursor((c) => Math.min(49, c + 1));
  };

  useEffect(() => {
    if (!loaded || !iframeRef.current) return;
    const win = iframeRef.current.contentWindow as StudioWindow | null;
    if (!win) return;

    win.StudioBridge = {
      onRendered: () => {},
      onError: (msg) => setStatus(msg),
      onSnapshot: (id, b64) => {
        const resolver = waitingRef.current.get(id);
        if (resolver) {
          waitingRef.current.delete(id);
          resolver(b64);
        }
      },
      onExport: (id, b64) => {
        const resolver = waitingRef.current.get(id);
        if (resolver) {
          waitingRef.current.delete(id);
          resolver(b64);
        }
      },
    };

    try {
      win.maxos?.render(current.kind, JSON.stringify(current.spec), JSON.stringify({ animate: true }));
    } catch {
      setStatus('Could not render Studio spec.');
    }
  }, [loaded, current]);

  const generateWithPrompt = async (kind: StudioKind, text: string) => {
    if (!text.trim()) return;
    setBusy(true);
    setStatus('Creating…');
    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, prompt: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed.');
      let spec = data.spec;
      if (kind === 'sheet' && Array.isArray(spec?.sheets)) {
        spec = evaluateWorkbook(spec.sheets as SheetDataInput[]);
      }
      pushItem({ kind, title: text.trim().slice(0, 32), spec });
      setStatus(null);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not create item.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && loaded) {
      onConsumeInitialPrompt?.();
      void generateWithPrompt(initialPrompt.kind, initialPrompt.prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, loaded]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy) return;
    const text = prompt.trim();
    setPrompt('');
    void generateWithPrompt(current.kind === 'image' ? 'drawing' : current.kind, text);
  };

  const handlePhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        pushItem({
          kind: 'image',
          title: file.name,
          spec: { phase: 'ready', src: reader.result, ai: false, animate: false },
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSave = async () => {
    const win = iframeRef.current?.contentWindow as StudioWindow | null;
    if (current.kind === '3d' && win?.maxos) {
      const id = `glb_${Date.now()}`;
      const b64 = await new Promise<string>((resolve) => {
        waitingRef.current.set(id, resolve);
        win.maxos!.exportGlb(id);
        setTimeout(() => {
          waitingRef.current.delete(id);
          resolve('');
        }, 5000);
      });
      if (b64) {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        downloadBlob(new Blob([bytes], { type: 'model/gltf-binary' }), 'max-studio-scene.glb');
        setStatus('Saved 3D model (GLB).');
        return;
      }
    }
    if ((current.kind === 'drawing' || current.kind === 'image') && win?.maxos) {
      const id = `snap_${Date.now()}`;
      const b64 = await new Promise<string>((resolve) => {
        waitingRef.current.set(id, resolve);
        win.maxos!.snapshot(id, 1024, 'image/png');
        setTimeout(() => {
          waitingRef.current.delete(id);
          resolve('');
        }, 5000);
      });
      if (b64) {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        downloadBlob(new Blob([bytes], { type: 'image/png' }), 'max-studio.png');
        setStatus('Saved PNG picture.');
        return;
      }
    }
    downloadBlob(
      new Blob([JSON.stringify(current.spec, null, 2)], { type: 'application/json' }),
      `max-studio-${current.kind}.json`
    );
    setStatus('Saved JSON spec.');
  };

  return (
    <div className="h-screen flex flex-col bg-[#0B0C0E] text-[#F3EFE9]">
      {/* Top Bar */}
      <header className="flex items-center gap-3 px-4 py-2.5 border-b border-[#F3EFE9]/10 bg-[#15171B] flex-wrap">
        <span className="text-[14px] font-semibold text-[#F3EFE9] whitespace-nowrap">
          Max Studio
        </span>
        <div className="flex items-center gap-1 bg-[#0B0C0E] p-1 rounded-xl max-w-full overflow-x-auto">
          {MODES.map((m) => {
            const active = current.kind === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => pushItem(sampleForKind(m.id))}
                className={`px-3 py-1 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#FF8A3D] text-[#0B0C0E]' : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handlePhoto}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F3EFE9]/15 text-[12px] text-[#F3EFE9] hover:bg-[#1C1F24] cursor-pointer whitespace-nowrap"
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#FF8A3D]" />
          Use a photo
        </button>
      </header>

      {/* AI Create Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 px-4 py-2 border-b border-[#F3EFE9]/10 bg-[#0B0C0E] min-w-0"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={`Describe a ${current.kind === 'image' ? 'drawing' : current.kind} for Max to create…`}
          className="flex-1 min-w-0 rounded-xl bg-[#15171B] border border-[#F3EFE9]/15 px-3.5 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none focus:border-[#FF8A3D]"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[13px] font-semibold disabled:opacity-40 hover:bg-[#FFC48A] cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {busy ? 'Creating…' : 'Create'}
        </button>
      </form>

      {status && (
        <div className="px-4 py-1.5 text-[12px] text-[#FFC48A] bg-[#15171B] border-b border-[#F3EFE9]/10 break-words [overflow-wrap:anywhere]">
          {status}
        </div>
      )}

      {/* Original Offline Bundled Renderer */}
      <div className="flex-1 relative min-h-0">
        <iframe
          ref={iframeRef}
          src="/studio/index.html"
          title="Max Studio Canvas"
          onLoad={() => setLoaded(true)}
          className="w-full h-full border-0 bg-[#0B0C0E]"
        />
      </div>

      {/* Bottom Action Bar */}
      <footer className="flex flex-wrap items-center justify-around gap-1 px-2 py-2 border-t border-[#F3EFE9]/10 bg-[#15171B]">
        <button
          type="button"
          disabled={cursor === 0}
          onClick={() => setCursor((c) => Math.max(0, c - 1))}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] text-[#F3EFE9] disabled:opacity-35 hover:bg-[#1C1F24] cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          Undo
        </button>
        <button
          type="button"
          disabled={cursor >= history.length - 1}
          onClick={() => setCursor((c) => Math.min(history.length - 1, c + 1))}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] text-[#F3EFE9] disabled:opacity-35 hover:bg-[#1C1F24] cursor-pointer"
        >
          <Redo2 className="w-4 h-4" />
          Redo
        </button>
        <button
          type="button"
          onClick={() => pushItem({ kind: 'drawing', title: 'Blank', spec: { background: '#15171B', elements: [] } })}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] text-[#F3EFE9] hover:bg-[#1C1F24] cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          Clear
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] text-[#FF8A3D] font-medium hover:bg-[#1C1F24] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Save
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] text-[#B0AAA2] hover:bg-[#1C1F24] hover:text-[#F3EFE9] cursor-pointer"
        >
          <X className="w-4 h-4" />
          Close
        </button>
      </footer>
    </div>
  );
}
