import { useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Folder,
  HardDrive,
  Laptop,
  Mic,
  Monitor,
  PersonStanding,
  Play,
  Search,
  Square,
  Wifi,
  X,
} from 'lucide-react';
import { EmberOrb } from './Brand';

type MacView = 'setup' | 'desktop' | 'package';
type ControlModeLabel = 'Show me' | 'Do this' | 'Work on this';

interface PermissionState {
  microphone: boolean;
  screen: boolean;
  accessibility: boolean;
}

const DEMO_STEPS = [
  {
    you: 'Find the next project meeting and save a brief on my Desktop.',
    max: 'Highlighting row 1 (Tue 10:00 UTC) and drafting in TextEdit.',
    rev: 1,
    docPath: '~/Desktop/project-brief.txt',
    highlightSave: false,
    docTitle: 'Project Sync (Draft)',
    docBody: 'Meeting: Tuesday sync (10:00 UTC)\nDestination: Desktop',
    mode: 'Do this' as ControlModeLabel,
  },
  {
    you: 'Use the Friday meeting instead, convert to Manila time and save in Documents.',
    max: 'Revision 2: cancelled stale Desktop save. Using Friday 18:00 PHT (Manila).',
    rev: 2,
    docPath: '~/Documents/project-brief.txt',
    highlightSave: false,
    docTitle: 'Project Sync (Draft)',
    docBody: 'Meeting: Friday review (18:00 PHT / Manila)\nDestination: Documents',
    mode: 'Do this' as ControlModeLabel,
  },
  {
    you: 'Show me where to save.',
    max: 'Pointing to Save without clicking. Take over anytime to edit the title.',
    rev: 2,
    docPath: '~/Documents/project-brief.txt',
    highlightSave: true,
    docTitle: 'Friday Manila Review',
    docBody: 'Meeting: Friday review (18:00 PHT / Manila)\nDestination: Documents',
    mode: 'Show me' as ControlModeLabel,
  },
  {
    you: 'Looks good, save it.',
    max: 'Re-read edited title, saved once to Documents, and verified on disk.',
    rev: 3,
    docPath: '~/Documents/Friday-Manila-Review.txt',
    highlightSave: false,
    docTitle: 'Friday Manila Review',
    docBody: 'Meeting: Friday review (18:00 PHT / Manila)\nStatus: Verified · No duplicates',
    mode: 'Work on this' as ControlModeLabel,
  },
];

const MILESTONES = [
  { id: 'M0.1', priority: 'P0', label: 'Source migration & DesktopController / InputLease contracts' },
  { id: 'M0.2', priority: 'P0', label: 'Menu-bar app shell, permissions matrix & macOS CI' },
  { id: 'M1', priority: 'P0', label: 'AXObserver, scoped capture & non-activating Show me highlights' },
  { id: 'M2', priority: 'P0', label: 'Finder & TextEdit adapters, single desktop owner & local Stop' },
  { id: 'M3', priority: 'P0', label: 'Live voice, English/Taglish steering & barge-in flush' },
  { id: 'M4', priority: 'P0', label: 'Isolated Playwright bridge & origin-checked browser tabs' },
  { id: 'M5', priority: 'P0', label: 'Goal runner, revision-bound approvals & postcondition proofs' },
  { id: 'M6', priority: 'P1', label: 'Crash recovery ledger, route learning & capability observer' },
  { id: 'M7', priority: 'P1', label: 'Qualification, Developer ID signing & notarized DMG' },
];

export function MacOSScreen({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<MacView>('setup');
  const [perms, setPerms] = useState<PermissionState>({
    microphone: true,
    screen: true,
    accessibility: true,
  });
  const [captionsOn, setCaptionsOn] = useState(true);
  const [finderOpen, setFinderOpen] = useState(true);
  const [demoIdx, setDemoIdx] = useState<number>(-1);
  const [mode, setMode] = useState<ControlModeLabel>('Do this');
  const [youLine, setYouLine] = useState('Buksan mo ang Documents.');
  const [maxLine, setMaxLine] = useState('Heto na ang mga file mo.');
  const [prompt, setPrompt] = useState('');
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const activeDemo = demoIdx >= 0 ? DEMO_STEPS[demoIdx] : null;
  const nowLabel = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const togglePermission = async (key: keyof PermissionState) => {
    if (key === 'microphone' && !perms.microphone && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        // Still allow preview toggle while reflecting real prompt attempt
      }
    }
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadBundle = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadStatus(null);
    try {
      const res = await fetch('/api/macos/download');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not download macOS package.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Max-OS-macOS-App.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadStatus('Downloaded Max-OS-macOS-App.zip. Run ./build-dmg.sh on a Mac or via the included GitHub Actions workflow to build the .dmg.');
    } catch (err) {
      setDownloadStatus(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const runPrompt = (e: FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setPrompt('');
    setYouLine(text);
    setCaptionsOn(true);
    if (/document|buksan|folder/i.test(text)) {
      setFinderOpen(true);
      setMaxLine('Heto na ang mga file mo.');
      setDemoIdx(-1);
    } else if (/friday|manila/i.test(text)) {
      setDemoIdx(1);
      setMode('Do this');
      setMaxLine(DEMO_STEPS[1].max);
    } else if (/show me|highlight/i.test(text)) {
      setDemoIdx(2);
      setMode('Show me');
      setMaxLine(DEMO_STEPS[2].max);
    } else if (/stop|cancel|hint/i.test(text)) {
      setDemoIdx(-1);
      setMaxLine('Stopped immediately. Zero stale actions dispatched.');
    } else {
      setMaxLine(`Ready on Mac (${mode}): "${text}"`);
    }
  };

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden bg-[#0B0C0E] text-[#F3EFE9]"
      style={{
        backgroundImage: [
          'radial-gradient(ellipse 90% 42% at 68% 24%, rgba(255, 138, 61, 0.24) 0%, rgba(162, 68, 28, 0.12) 38%, transparent 72%)',
          'radial-gradient(ellipse 80% 35% at 24% 80%, rgba(255, 138, 61, 0.22) 0%, rgba(110, 42, 24, 0.1) 42%, transparent 76%)',
          'linear-gradient(150deg, #07080A 0%, #160D09 48%, #090A0D 100%)',
        ].join(', '),
      }}
    >
      {/* macOS Top Menu Bar */}
      <header className="h-8 px-4 flex items-center gap-4 bg-[#0B0C0E]/75 backdrop-blur-md border-b border-[#F3EFE9]/10 text-[12px] select-none shrink-0 min-w-0">
        <div className="flex items-center gap-3.5 min-w-0 overflow-x-auto">
          <span className="font-semibold text-[#F3EFE9] shrink-0">max</span>
          <button
            type="button"
            onClick={() => setView('setup')}
            className={`shrink-0 px-2 py-0.5 rounded transition-colors cursor-pointer ${
              view === 'setup' ? 'bg-[#F3EFE9]/15 text-[#F3EFE9]' : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
            }`}
          >
            Setup
          </button>
          <button
            type="button"
            onClick={() => setView('desktop')}
            className={`shrink-0 px-2 py-0.5 rounded transition-colors cursor-pointer ${
              view === 'desktop' ? 'bg-[#F3EFE9]/15 text-[#F3EFE9]' : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
            }`}
          >
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setView('package')}
            className={`shrink-0 px-2 py-0.5 rounded transition-colors cursor-pointer ${
              view === 'package' ? 'bg-[#F3EFE9]/15 text-[#F3EFE9]' : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
            }`}
          >
            DMG &amp; Spec
          </button>
        </div>
        <div className="flex-1" />
        <div className="hidden sm:flex items-center gap-3 text-[#B0AAA2] shrink-0">
          <Wifi className="w-3.5 h-3.5" />
          <Search className="w-3.5 h-3.5" />
          <span className="tabular-nums">{nowLabel}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close macOS preview"
          className="shrink-0 p-1 rounded hover:bg-[#F3EFE9]/15 text-[#B0AAA2] hover:text-[#F3EFE9] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 relative min-h-0 overflow-y-auto flex items-center justify-center p-4 sm:p-6">
        {view === 'setup' && (
          <div className="w-full max-w-[440px] rounded-[18px] bg-[#0F1115]/95 border border-[#F3EFE9]/12 shadow-2xl overflow-hidden flex flex-col">
            {/* macOS Window Titlebar */}
            <div className="h-10 px-4 flex items-center border-b border-[#F3EFE9]/8 bg-[#15171B]/90">
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-3 h-3 rounded-full bg-[#FF5F57] cursor-pointer"
                />
                <span className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
                <span className="w-3 h-3 rounded-full bg-[#28C840]" />
              </div>
              <div className="flex-1 text-center text-[13px] font-semibold text-[#F3EFE9] pr-10">
                max
              </div>
            </div>

            {/* Setup Body */}
            <div className="p-6 flex flex-col items-center text-center gap-4">
              <EmberOrb
                active={true}
                level={0.18}
                hasError={false}
                name="Max"
                onClick={() => setView('desktop')}
              />

              <div className="space-y-1">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F3EFE9]">
                  Set up Max OS
                </h1>
                <p className="text-[13px] text-[#B0AAA2]">Choose how Max works on your Mac.</p>
              </div>

              {/* Permissions Card */}
              <div className="w-full rounded-2xl bg-[#15171B] border border-[#F3EFE9]/12 overflow-hidden text-left">
                {[
                  {
                    key: 'microphone' as const,
                    icon: <Mic className="w-5 h-5 text-[#F3EFE9]" />,
                    title: 'Microphone',
                    desc: 'Talk to Max',
                  },
                  {
                    key: 'screen' as const,
                    icon: <Monitor className="w-5 h-5 text-[#F3EFE9]" />,
                    title: 'Screen Recording',
                    desc: 'Let Max see your screen',
                  },
                  {
                    key: 'accessibility' as const,
                    icon: <PersonStanding className="w-5 h-5 text-[#F3EFE9]" />,
                    title: 'Accessibility',
                    desc: 'Let Max click and type',
                  },
                ].map((row, idx) => {
                  const granted = perms[row.key];
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => void togglePermission(row.key)}
                      className={`w-full flex items-center gap-3.5 px-4 py-3.5 hover:bg-[#1C1F24]/70 transition-colors cursor-pointer min-w-0 ${
                        idx > 0 ? 'border-t border-[#F3EFE9]/8' : ''
                      }`}
                    >
                      <span className="shrink-0">{row.icon}</span>
                      <span className="flex-1 min-w-0 text-left">
                        <span className="block text-[14px] font-semibold text-[#F3EFE9] break-words">
                          {row.title}
                        </span>
                        <span className="block text-[12px] text-[#B0AAA2] break-words">
                          {row.desc}
                        </span>
                      </span>
                      <span className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#F3EFE9]">
                        {granted && <Check className="w-4 h-4 text-[#FF8A3D]" />}
                        {granted ? 'Allowed' : 'Allow'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Conversation Captions Toggle */}
              <div className="w-full rounded-2xl bg-[#15171B] border border-[#F3EFE9]/12 px-4 py-3 flex items-center gap-3 min-w-0">
                <span className="shrink-0 px-1.5 py-0.5 rounded-md border border-[#F3EFE9]/80 text-[11px] font-bold text-[#F3EFE9]">
                  CC
                </span>
                <span className="flex-1 min-w-0 text-left text-[14px] font-semibold text-[#F3EFE9] break-words">
                  Conversation captions
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={captionsOn}
                  aria-label="Conversation captions"
                  onClick={() => setCaptionsOn((v) => !v)}
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                    captionsOn ? 'bg-[#FF8A3D]' : 'bg-[#2A2E35]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#F3EFE9] transition-transform ${
                      captionsOn ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Start Max */}
              <button
                type="button"
                onClick={() => setView('desktop')}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#FF8A3D] text-[#0B0C0E] text-[15px] font-semibold hover:bg-[#FFC48A] transition-colors cursor-pointer"
              >
                Start Max
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadBundle()}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B0AAA2] hover:text-[#FF8A3D] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloading ? 'Packaging macOS bundle…' : 'Download macOS app kit (.zip)'}
              </button>
              {downloadStatus && (
                <p className="text-[12px] text-[#FFC48A] break-words [overflow-wrap:anywhere]">
                  {downloadStatus}
                </p>
              )}
            </div>
          </div>
        )}

        {view === 'desktop' && (
          <div className="w-full h-full relative flex flex-col justify-between gap-4 min-h-[480px]">
            {/* Top floating mode bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#15171B]/90 border border-[#F3EFE9]/12">
                {(['Show me', 'Do this', 'Work on this'] as ControlModeLabel[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-1 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                      mode === m ? 'bg-[#FF8A3D] text-[#0B0C0E]' : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = (demoIdx + 1) % DEMO_STEPS.length;
                    setDemoIdx(next);
                    setYouLine(DEMO_STEPS[next].you);
                    setMaxLine(DEMO_STEPS[next].max);
                    setMode(DEMO_STEPS[next].mode);
                    setCaptionsOn(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15171B]/90 border border-[#F3EFE9]/15 text-[12px] font-medium text-[#FF8A3D] hover:border-[#FF8A3D]/60 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {demoIdx < 0 ? 'Run M0.1 demo' : `Next step (${demoIdx + 1}/${DEMO_STEPS.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoIdx(-1);
                    setMaxLine('Stopped locally. Pending actions cancelled.');
                    setCaptionsOn(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15171B]/90 border border-[#FF8A8A]/40 text-[12px] font-medium text-[#FF8A8A] hover:bg-[#3A1F25] cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Stop
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadBundle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[12px] font-semibold hover:bg-[#FFC48A] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Get Mac App
                </button>
              </div>
            </div>

            {/* Simulated Mac Windows */}
            <div className="flex-1 flex flex-wrap items-start gap-4 min-h-0">
              {finderOpen && (
                <div className="w-full max-w-[540px] rounded-2xl bg-[#111317]/95 border border-[#F3EFE9]/14 shadow-2xl overflow-hidden flex flex-col">
                  <div className="h-11 px-4 flex items-center gap-3 bg-[#1A1C21] border-b border-[#F3EFE9]/8">
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFinderOpen(false)}
                        aria-label="Close Finder window"
                        className="w-3 h-3 rounded-full bg-[#FF5F57] cursor-pointer"
                      />
                      <span className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
                      <span className="w-3 h-3 rounded-full bg-[#28C840]" />
                    </div>
                    <div className="flex items-center gap-1 text-[#8C867F] shrink-0">
                      <ChevronLeft className="w-4 h-4" />
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <span className="text-[14px] font-semibold text-[#F3EFE9] truncate">Documents</span>
                  </div>
                  <div className="flex min-h-[240px]">
                    <aside className="w-36 shrink-0 bg-[#15171B] border-r border-[#F3EFE9]/8 p-3 space-y-1 text-[12px] hidden sm:block">
                      <div className="text-[11px] font-semibold text-[#8C867F] px-2 pb-1">Favorites</div>
                      {[
                        { label: 'Applications', active: false },
                        { label: 'Desktop', active: false },
                        { label: 'Documents', active: true },
                        { label: 'Downloads', active: false },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg ${
                            item.active ? 'bg-[#2A2E35] text-[#F3EFE9]' : 'text-[#B0AAA2]'
                          }`}
                        >
                          <HardDrive className="w-3.5 h-3.5 text-[#FF8A3D] shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </div>
                      ))}
                    </aside>
                    <div className="flex-1 p-5 flex flex-wrap content-start gap-6 min-w-0">
                      {['Projects', 'Briefs', 'Assets'].map((folder) => (
                        <div key={folder} className="flex flex-col items-center gap-1.5 w-20">
                          <Folder className="w-12 h-12 text-[#38A9F4] fill-[#38A9F4]" />
                          <span className="text-[12px] text-[#F3EFE9] truncate max-w-full">{folder}</span>
                        </div>
                      ))}
                      {activeDemo && activeDemo.rev >= 3 && (
                        <div className="flex flex-col items-center gap-1.5 w-24">
                          <FileText className="w-11 h-11 text-[#FFC48A]" />
                          <span className="text-[11px] text-[#FFC48A] text-center break-words leading-tight">
                            Friday-Manila-Review.txt
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeDemo && (
                <div className="w-full max-w-[340px] rounded-2xl bg-[#111317]/95 border border-[#FF8A3D]/40 shadow-2xl overflow-hidden">
                  <div className="h-9 px-3 flex items-center justify-between bg-[#1A1C21] border-b border-[#F3EFE9]/8 text-[12px]">
                    <span className="font-semibold text-[#F3EFE9] truncate">
                      TextEdit · {activeDemo.docTitle}
                    </span>
                    <span className="text-[#FF8A3D] shrink-0 font-mono-code">rev {activeDemo.rev}</span>
                  </div>
                  <div className="p-4 space-y-3">
                    <pre className="text-[12px] font-mono-code text-[#D4CEC6] whitespace-pre-wrap break-words [overflow-wrap:anywhere] m-0">
                      {activeDemo.docBody}
                    </pre>
                    <div className="text-[11px] text-[#8C867F] break-all">{activeDemo.docPath}</div>
                    <div className="flex justify-end">
                      <span
                        className={`px-3 py-1 rounded-lg text-[12px] font-semibold border transition-all ${
                          activeDemo.highlightSave
                            ? 'border-[#FF8A3D] bg-[#FF8A3D]/20 text-[#FF8A3D] ring-2 ring-[#FF8A3D]/60'
                            : 'border-[#F3EFE9]/15 text-[#B0AAA2]'
                        }`}
                      >
                        {activeDemo.highlightSave ? 'Save (Highlighted — no click)' : 'Save'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Floating Bottom Bar: Input + Bilingual Caption Pill + Orb */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <form
                onSubmit={runPrompt}
                className="flex-1 min-w-[220px] max-w-md flex items-center gap-2 rounded-2xl bg-[#15171B]/90 border border-[#F3EFE9]/15 p-1.5 pl-4 backdrop-blur-md focus-within:border-[#FF8A3D]"
              >
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Try: Buksan mo ang Documents."
                  className="flex-1 min-w-0 bg-transparent py-1.5 text-[13px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[12px] font-semibold cursor-pointer"
                >
                  Send
                </button>
              </form>

              {/* Floating Caption Pill + Glowing Orb (exact match to screenshots 2 & 3) */}
              <div className="flex items-center gap-3 max-w-full ml-auto">
                {captionsOn ? (
                  <div className="flex items-center gap-4 max-w-[380px] min-w-0 px-4 py-3 rounded-[18px] bg-[#111317]/90 border border-[#FFC48A]/25 backdrop-blur-md shadow-2xl">
                    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px] leading-snug min-w-0">
                      <span className="text-[#B0AAA2] font-medium">You</span>
                      <span className="text-[#D4CEC6] break-words [overflow-wrap:anywhere]">{youLine}</span>
                      <span className="text-[#FF8A3D] font-semibold">Max</span>
                      <span className="text-[#F3EFE9] font-semibold break-words [overflow-wrap:anywhere]">
                        {maxLine}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCaptionsOn(false)}
                      title="Hide captions"
                      className="shrink-0 px-1.5 py-0.5 rounded-md border border-[#FF8A3D] text-[11px] font-bold text-[#FF8A3D] hover:bg-[#FF8A3D]/15 cursor-pointer"
                    >
                      CC
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCaptionsOn(true)}
                    title="Show captions"
                    className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#111317]/85 border border-[#F3EFE9]/15 text-[11px] font-bold text-[#B0AAA2] hover:text-[#FF8A3D] hover:border-[#FF8A3D]/50 cursor-pointer"
                  >
                    CC
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCaptionsOn((v) => !v)}
                  aria-label="Toggle Max captions"
                  className="w-16 h-16 rounded-full shrink-0 cursor-pointer transition-transform active:scale-95"
                  style={{
                    background:
                      'radial-gradient(circle at 28% 24%, #FFF3DF 0%, #FFC48A 20%, #FF8A3D 44%, rgba(226, 85, 122, 0.94) 74%, #59254C 98%)',
                    boxShadow:
                      '0 0 28px rgba(255, 138, 61, 0.52), 0 0 54px rgba(226, 85, 122, 0.28), inset -6px -8px 18px rgba(90, 20, 62, 0.65)',
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {view === 'package' && (
          <div className="w-full max-w-2xl space-y-4 self-start py-2">
            <div className="max-card p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF8A3D]/15 flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5 text-[#FF8A3D]" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="font-display text-xl font-semibold text-[#F3EFE9]">
                    Max OS for macOS (.dmg build kit)
                  </h2>
                  <p className="text-[13px] text-[#B0AAA2] leading-relaxed break-words">
                    Includes the runnable Electron macOS app (Setup window, transparent floating orb,
                    bilingual CC pill, tray menu, real permission checks), the M0.1 Swift{' '}
                    <span className="font-mono-code text-[#F3EFE9]">DesktopController</span>{' '}
                    contracts, <span className="font-mono-code text-[#F3EFE9]">build-dmg.sh</span>,
                    and a GitHub Actions workflow that builds an{' '}
                    <span className="font-mono-code text-[#F3EFE9]">arm64/x64 .dmg</span> on{' '}
                    <span className="font-mono-code text-[#F3EFE9]">macos-latest</span>.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadBundle()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold hover:bg-[#FFC48A] disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {downloading ? 'Preparing zip…' : 'Download Max-OS-macOS-App.zip'}
                </button>
                <span className="text-[12px] text-[#8C867F] break-words">
                  Native .dmg packaging requires macOS or the included GitHub Actions workflow.
                </span>
              </div>

              {downloadStatus && (
                <div className="p-3 rounded-xl bg-[#0B0C0E]/70 border border-[#FF8A3D]/35 text-[13px] text-[#FFC48A] break-words [overflow-wrap:anywhere]">
                  {downloadStatus}
                </div>
              )}

              <div className="rounded-xl bg-[#0B0C0E]/80 border border-[#F3EFE9]/10 p-3.5 font-mono-code text-[12px] text-[#D4CEC6] space-y-1 overflow-x-auto">
                <div>unzip Max-OS-macOS-App.zip &amp;&amp; cd Max-OS-macOS</div>
                <div>chmod +x build-dmg.sh &amp;&amp; ./build-dmg.sh</div>
              </div>
            </div>

            <div className="max-card p-5 space-y-3">
              <h3 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#8C867F]">
                Computer Use Roadmap (M0.1 – M7)
              </h3>
              <div className="space-y-2">
                {MILESTONES.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start gap-3 py-1.5 border-b border-[#F3EFE9]/8 last:border-0 min-w-0"
                  >
                    <span className="shrink-0 font-mono-code text-[12px] font-semibold text-[#FF8A3D] w-12">
                      {m.id}
                    </span>
                    <span className="shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-[#2A2E35] text-[#F3EFE9]">
                      {m.priority}
                    </span>
                    <span className="flex-1 min-w-0 text-[13px] text-[#F3EFE9] break-words">
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
