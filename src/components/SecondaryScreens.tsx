import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, RefreshCw } from 'lucide-react';
import { computeSpeedStats, loadLedger, loadUsage } from '../core/usageLedger';
import {
  ALL_GAP_STATUSES,
  formatCapabilityReport,
  loadCapabilities,
  saveCapabilities,
} from '../core/observerStore';
import type { CapabilityRecord, GapStatus, UsageStats } from '../core/types';
import { Lockup } from './Brand';
import { DisclosureContent } from './OnboardingScreens';
import { Note, ScreenHeader, Section } from './Parts';

function UsageBlock({ title, u }: { title: string; u: UsageStats }) {
  return (
    <Section title={title}>
      <div className="font-display text-xl font-semibold text-[#F3EFE9] tabular-nums">
        About ${u.estimatedCostUsd.toFixed(3)}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[13px] font-mono-code text-[#B0AAA2] tabular-nums">
        <div className="min-w-0 break-words">Audio in: {u.audioInTokens}</div>
        <div className="min-w-0 break-words">Audio out: {u.audioOutTokens}</div>
        <div className="min-w-0 break-words">Text in: {u.textInTokens}</div>
        <div className="min-w-0 break-words">Text out: {u.textOutTokens}</div>
        <div className="min-w-0 break-words">Images: {u.videoInTokens}</div>
      </div>
    </Section>
  );
}

export function UsageScreen({ onBack }: { onBack: () => void }) {
  const usage = useMemo(() => loadUsage(), []);
  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Usage" onBack={onBack} />
      <UsageBlock title="Today" u={usage.today} />
      <UsageBlock title="This month" u={usage.month} />
      <Note>
        Estimated from session token counts recorded in this browser. Your provider&apos;s bill is
        the real figure.
      </Note>
    </div>
  );
}

export function DiagnosticsScreen({ onBack }: { onBack: () => void }) {
  const [entries] = useState(loadLedger);
  const stats = useMemo(() => computeSpeedStats(entries), [entries]);
  const [copied, setCopied] = useState(false);

  const lines = entries
    .slice()
    .reverse()
    .map(
      (e) =>
        `${new Date(e.timestamp).toISOString().slice(11, 19)}  ${e.tool} [${e.outcome}]  ${e.argSummary}  (${e.durationMs}ms)`
    );

  const copyAll = () => {
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Diagnostics" onBack={onBack} />
      <Note>Names, lengths and outcomes only: no speech, screen text or typed text.</Note>

      {stats.length > 0 && (
        <Section title="Speed">
          <Note>Last {entries.length} actions, p50 / p90 in milliseconds.</Note>
          <div className="space-y-1.5 font-mono-code text-[12px] text-[#B0AAA2] tabular-nums">
            {stats.map((s) => (
              <div key={s.tool} className="break-words [overflow-wrap:anywhere]">
                {s.tool} · {s.count}× · {s.p50} / {s.p90} ms
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Recent actions">
        <div className="flex justify-end">
          <button
            type="button"
            disabled={lines.length === 0}
            onClick={copyAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F3EFE9]/15 text-[12px] text-[#F3EFE9] disabled:opacity-40 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        {lines.length === 0 ? (
          <Note>Nothing yet.</Note>
        ) : (
          <div className="space-y-1 font-mono-code text-[12px] text-[#B0AAA2] max-h-96 overflow-y-auto">
            {lines.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap break-all">
                {line}
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

export function AboutScreen({
  onOpenLegal,
  onBack,
}: {
  onOpenLegal: () => void;
  onBack: () => void;
}) {
  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-6">
      <ScreenHeader title="About" onBack={onBack} />
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Lockup />
        <div className="font-mono-code text-[12px] text-[#8C867F]">Max OS 0.7.3</div>
        <button
          type="button"
          onClick={onOpenLegal}
          className="mt-2 px-4 py-2 text-[14px] font-medium text-[#FF8A3D] hover:underline cursor-pointer"
        >
          Privacy &amp; legal
        </button>
      </div>
    </div>
  );
}

export function LegalScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Privacy & legal" onBack={onBack} />
      <DisclosureContent />
      <Section title="Fonts & libraries">
        <Note>
          Space Grotesk, Inter and JetBrains Mono are used under the SIL Open Font License 1.1.
          three.js is used under the MIT License. License texts are bundled under /licenses/.
        </Note>
      </Section>
    </div>
  );
}

export function BrainsScreen({ onBack }: { onBack: () => void }) {
  const [roles, setRoles] = useState<Record<string, string>>({
    Operator: 'Auto (Built-in)',
    Vision: 'Auto (Built-in)',
    Studio: 'Auto (Built-in)',
    Coding: 'Auto (Built-in)',
  });

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <ScreenHeader title="Brains" onBack={onBack} />
      <Note>
        In the browser edition, Max routes Operator, Studio, and Coding requests automatically
        through the server-side gateway fallback. No Termux setup is required.
      </Note>
      <Section title="Local gateway">
        <div className="text-[15px] font-medium text-[#F3EFE9]">Gateway: Built-in server ready</div>
        <Note>
          Optional Termux + OpenCode routing applies only to the native Android app; web sessions
          automatically use the built-in text model.
        </Note>
      </Section>
      <Section title="Roles">
        {Object.entries(roles).map(([role, value]) => (
          <div key={role} className="flex items-center justify-between gap-4 py-1.5 min-w-0">
            <div className="min-w-0">
              <div className="text-[15px] text-[#F3EFE9] break-words">{role}</div>
              <div className="text-[12px] text-[#8C867F] break-words">Uses approved server model</div>
            </div>
            <select
              value={value}
              onChange={(e) => setRoles((prev) => ({ ...prev, [role]: e.target.value }))}
              className="shrink-0 max-w-[55%] min-w-0 rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3 py-1.5 text-[13px] text-[#F3EFE9]"
            >
              <option value="Auto (Built-in)">Auto (Built-in)</option>
              <option value="Quick">Quick</option>
              <option value="Balanced">Balanced</option>
              <option value="Deep">Deep</option>
            </select>
          </div>
        ))}
      </Section>
    </div>
  );
}

export function ObserverScreen({ onBack }: { onBack: () => void }) {
  const [unlocked, setUnlocked] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<CapabilityRecord[]>(loadCapabilities);

  const report = useMemo(() => formatCapabilityReport(records), [records]);

  const handleUnlock = () => {
    if (code.length < 4) {
      setError('Enter a 4+ digit developer code.');
      return;
    }
    setUnlocked(true);
    setError(null);
    setCode('');
  };

  const setStatus = (id: string, status: GapStatus) => {
    const next = records.map((r) => (r.id === id ? { ...r, status } : r));
    setRecords(next);
    saveCapabilities(next);
  };

  const downloadReport = () => {
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'max-capability-report.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!unlocked) {
    return (
      <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4">
        <ScreenHeader title="MAX Capability Observer" onBack={onBack} />
        <Section title="Developer Access Required">
          <Note>Enter an access code to view the local capability gap ledger.</Note>
          <input
            type="password"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 12))}
            placeholder="Access code"
            className="w-full rounded-xl bg-[#0B0C0E] border border-[#F3EFE9]/15 px-3.5 py-2.5 text-[15px] text-[#F3EFE9]"
          />
          {error && <p className="text-[13px] text-[#FF8A8A]">{error}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleUnlock}
              className="px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold cursor-pointer"
            >
              Unlock
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-xl border border-[#F3EFE9]/20 text-[14px] text-[#F3EFE9] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </Section>
      </div>
    );
  }

  return (
    <div className="min-h-full max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-12">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <ScreenHeader title="MAX Capability Observer" onBack={onBack} />
        </div>
        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="shrink-0 px-3 py-1.5 rounded-xl border border-[#F3EFE9]/20 text-[13px] text-[#F3EFE9] cursor-pointer"
        >
          Lock
        </button>
      </div>
      <Section title="Observer">
        <div className="text-[14px] text-[#F3EFE9] tabular-nums">
          Total gaps: {records.length} · Open:{' '}
          {records.filter((r) => r.status !== 'RESOLVED' && r.status !== 'VERIFIED' && r.status !== 'DISMISSED').length}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRecords(loadCapabilities())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F3EFE9]/15 text-[12px] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(report).catch(() => {})}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[12px] font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy report
          </button>
          <button
            type="button"
            onClick={downloadReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F3EFE9]/15 text-[12px] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download TXT
          </button>
        </div>
      </Section>

      <pre className="max-card p-4 text-[12px] font-mono-code text-[#B0AAA2] overflow-x-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
        {report}
      </pre>

      <Section title="Track records">
        {records.length === 0 ? (
          <Note>Nothing observed yet.</Note>
        ) : (
          <div className="space-y-2">
            {records.map((r) => (
              <div key={r.id} className="flex items-center gap-3 py-2 border-b border-[#F3EFE9]/10 last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] text-[#F3EFE9] truncate">
                    {r.id} {r.title}
                  </div>
                  <div className="text-[12px] text-[#8C867F]">Seen {r.occurrenceCount}×</div>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => setStatus(r.id, e.target.value as GapStatus)}
                  className="shrink-0 max-w-[45%] rounded-lg bg-[#0B0C0E] border border-[#F3EFE9]/15 px-2 py-1 text-[12px] text-[#F3EFE9]"
                >
                  {ALL_GAP_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

export function CameraScreen({
  name,
  caption,
  onClose,
}: {
  name: string;
  caption: string;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    const timer = setTimeout(onClose, 5 * 60 * 1000); // 5 min safety cap

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => {
        setError('Camera permission was denied or no camera is available.');
      });

    return () => {
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, onClose]);

  return (
    <div className="fixed inset-0 bg-black flex flex-col">
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="h-full flex items-center justify-center p-6 text-center text-[#FF8A8A]">
            {error}
          </div>
        ) : (
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        )}
        <button
          type="button"
          onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
          className="absolute top-4 right-4 px-4 py-2 rounded-xl bg-[#0B0C0E]/75 border border-[#F3EFE9]/20 text-[13px] font-medium text-[#F3EFE9] cursor-pointer"
        >
          Flip
        </button>
      </div>
      <div className="p-5 bg-black/80 text-center space-y-3">
        <p className="text-[16px] text-[#F3EFE9] break-words [overflow-wrap:anywhere]">
          {caption || `${name} can see this. Ask away.`}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2.5 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold cursor-pointer"
        >
          Close camera
        </button>
      </div>
    </div>
  );
}
