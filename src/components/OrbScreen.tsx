import {
  Camera,
  Captions,
  Code2,
  Globe,
  Laptop,
  Mic,
  MicOff,
  Palette,
  Send,
  Settings,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { AgentState, PendingConfirmation, Page } from '../core/types';
import { EmberOrb, Wordmark } from './Brand';
import { BarButton } from './Parts';

function greeting(hour: number): string {
  if (hour >= 5 && hour <= 10) return 'Magandang umaga.';
  if (hour >= 11 && hour <= 12) return 'Magandang tanghali.';
  if (hour >= 13 && hour <= 17) return 'Magandang hapon.';
  return 'Magandang gabi.';
}

function statusLabel(name: string, s: AgentState): string {
  if (s.phase === 'Connecting') return 'Connecting…';
  if (s.phase === 'Reconnecting') return 'Reconnecting…';
  if (s.phase === 'Ending') return 'Ending…';
  if (s.error) return 'Check setup';
  if (!s.active) return `${name} · Ready`;
  if (s.takenOver) return 'You’re in control';
  if (s.phase === 'Speaking') return 'Speaking';
  if (s.workingIn) return `Working in ${s.workingIn}`;
  if (s.muted) return 'Muted';
  if (s.phase === 'Thinking') return 'Thinking…';
  if (s.textOnly) return 'Text · Mic off';
  return 'Listening…';
}

const TRY_PROMPTS = [
  'Draw an ember sunset in Studio',
  'Remember that Kim is my wife',
  'Text Kim: pauwi na ako',
  'Search DuckDuckGo for lofi',
  'Create a focus timer in Code',
  'Pay ₱500 electricity bill',
];

function ConfirmCard({
  name,
  confirmation,
  onAnswer,
}: {
  name: string;
  confirmation: PendingConfirmation;
  onAnswer: (id: string, approved: boolean) => void;
}) {
  return (
    <div className="w-full max-w-md rounded-[18px] bg-[#1C1F24] border border-[#FF8A3D] p-4 space-y-3 text-left overflow-hidden min-w-0">
      <div className="text-[12px] font-medium text-[#FF8A3D] break-words">{name} needs your OK</div>
      <div className="text-[16px] font-semibold text-[#F3EFE9] break-words [overflow-wrap:anywhere]">
        {confirmation.question}
      </div>
      {confirmation.requiresApproveTap && (
        <div className="text-[12px] text-[#B0AAA2] break-words">
          Payments require an explicit tap on Approve before anything runs.
        </div>
      )}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onAnswer(confirmation.id, false)}
          className="flex-1 py-2.5 px-4 rounded-xl border border-[#F3EFE9]/20 text-[#F3EFE9] text-[14px] font-medium hover:bg-[#2A2E35] transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onAnswer(confirmation.id, true)}
          className="flex-1 py-2.5 px-4 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[14px] font-semibold hover:bg-[#FFC48A] transition-colors cursor-pointer"
        >
          Approve
        </button>
      </div>
    </div>
  );
}

interface OrbScreenProps {
  name: string;
  state: AgentState;
  wakeWordOn: boolean;
  onOrbTap: () => void;
  onToggleMute: () => void;
  onToggleTextOnly: () => void;
  onTakeOver: () => void;
  onMessage: (text: string) => void;
  onAnswer: (id: string, approved: boolean) => void;
  onNavigate: (page: Page) => void;
  onWakeWordOn: () => void;
}

export function OrbScreen({
  name,
  state,
  wakeWordOn,
  onOrbTap,
  onToggleMute,
  onToggleTextOnly,
  onTakeOver,
  onMessage,
  onAnswer,
  onNavigate,
  onWakeWordOn,
}: OrbScreenProps) {
  const [draft, setDraft] = useState('');
  const [showCaptions, setShowCaptions] = useState(true);

  const canSend = draft.trim().length > 0 && state.phase !== 'Thinking';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    const text = draft.trim();
    setDraft('');
    onMessage(text);
  };

  return (
    <div className="min-h-full flex flex-col px-5 py-3 max-w-4xl mx-auto w-full">
      {/* Top Bar */}
      <header className="flex items-center gap-3 py-2">
        <Wordmark size={24} />
        <div className="flex-1 flex justify-end min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 max-w-full min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF8A3D] shrink-0" />
            <span className="text-[12px] font-medium text-[#F3EFE9] truncate">
              {statusLabel(name, state)}
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-label="Settings"
          onClick={() => onNavigate('SETTINGS')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#B0AAA2] hover:text-[#F3EFE9] hover:bg-[#1C1F24] transition-colors cursor-pointer shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Main Centered Canvas */}
      <main className="flex-1 flex flex-col items-center justify-center gap-5 py-6 text-center">
        {!state.active && (
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3EFE9]">
              {greeting(new Date().getHours())}
            </h1>
            <p className="text-[15px] text-[#B0AAA2]">
              {wakeWordOn ? 'Say "Hey Max", or tap the orb.' : 'Tap the orb to talk or type below.'}
            </p>
          </div>
        )}

        <EmberOrb
          active={state.active}
          level={state.level}
          hasError={Boolean(state.error)}
          name={name}
          onClick={onOrbTap}
        />

        {state.error && (
          <p className="text-[15px] text-[#FF8A8A] max-w-md w-full leading-relaxed break-words [overflow-wrap:anywhere]">
            {state.error}
          </p>
        )}

        {state.active ? (
          <div className="w-full min-w-0 flex flex-col items-center gap-3.5">
            {state.takenOver ? (
              <p className="text-[14px] text-[#FF8A3D] max-w-full break-words">
                Actions stopped. Send a new request or resume from here.
              </p>
            ) : (
              state.activity && (
                <p className="text-[14px] text-[#FF8A3D] max-w-full break-words [overflow-wrap:anywhere]">
                  {state.activity}
                </p>
              )
            )}

            {(showCaptions || state.textOnly) && (
              <div className="w-full max-w-xl min-w-0 space-y-3">
                {state.userLine && (
                  <div className="inline-block max-w-full px-4 py-2.5 rounded-[18px] bg-[#15171B] border border-[#F3EFE9]/12 text-[14px] text-[#B0AAA2] text-left break-words [overflow-wrap:anywhere] overflow-hidden">
                    {state.userLine}
                  </div>
                )}
                {state.captions.length > 0 && (
                  <p className="text-[17px] font-medium text-[#F3EFE9] leading-relaxed break-words [overflow-wrap:anywhere]">
                    <span className="text-[#FF8A3D] mr-2">{name}</span>
                    {state.captions.join(' ')}
                  </p>
                )}
              </div>
            )}

            {state.confirmation && (
              <ConfirmCard
                name={name}
                confirmation={state.confirmation}
                onAnswer={onAnswer}
              />
            )}

            <div className="flex items-center justify-center gap-6 pt-1">
              <button
                type="button"
                onClick={onTakeOver}
                className="text-[14px] font-medium text-[#FF8A3D] hover:underline cursor-pointer"
              >
                {state.takenOver ? 'Resume' : 'Take over'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('STUDIO')}
                className="text-[14px] font-medium text-[#B0AAA2] hover:text-[#F3EFE9] cursor-pointer"
              >
                Studio
              </button>
              <button
                type="button"
                onClick={onOrbTap}
                className="text-[14px] font-medium text-[#FF8A8A] hover:underline cursor-pointer"
              >
                Stop
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl flex flex-col items-center gap-5">
            <p className="text-[14px] text-[#B0AAA2]">
              {state.error ? 'Tap to try again' : 'Tap to talk'}
            </p>

            {/* Quick Workspace Links */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('STUDIO')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 text-[13px] text-[#F3EFE9] hover:border-[#FF8A3D]/60 transition-colors cursor-pointer"
              >
                <Palette className="w-4 h-4 text-[#FF8A3D]" />
                Max Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('BROWSER')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 text-[13px] text-[#F3EFE9] hover:border-[#FF8A3D]/60 transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#FF8A3D]" />
                Max Browser
              </button>
              <button
                type="button"
                onClick={() => onNavigate('CODE')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 text-[13px] text-[#F3EFE9] hover:border-[#FF8A3D]/60 transition-colors cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-[#FF8A3D]" />
                Code
              </button>
              <button
                type="button"
                onClick={() => onNavigate('MACOS')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 text-[13px] text-[#F3EFE9] hover:border-[#FF8A3D]/60 transition-colors cursor-pointer"
              >
                <Laptop className="w-4 h-4 text-[#FF8A3D]" />
                Mac OS
              </button>
            </div>

            {!wakeWordOn && (
              <button
                type="button"
                onClick={onWakeWordOn}
                className="text-[13px] font-medium text-[#FF8A3D] hover:underline cursor-pointer"
              >
                Turn on &quot;Hey Max&quot;
              </button>
            )}

            <div className="w-full text-left space-y-2.5 pt-2">
              <div className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#8C867F]">
                Try a request
              </div>
              <div className="flex flex-wrap gap-2">
                {TRY_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="px-3.5 py-2 rounded-full bg-[#15171B] border border-[#F3EFE9]/12 text-[13px] text-[#F3EFE9] text-left max-w-full break-words hover:border-[#FF8A3D]/50 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Input + Session Action Bar */}
      <footer className="space-y-2 pb-2">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-[18px] bg-[#15171B] border border-[#F3EFE9]/15 p-1.5 pl-4 focus-within:border-[#FF8A3D]"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, 1000))}
            placeholder={state.active ? 'Steer Max' : 'Message Max'}
            aria-label={state.active ? 'Steer Max' : 'Message Max'}
            className="flex-1 min-w-0 bg-transparent py-2 text-[15px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!canSend}
            className="shrink-0 px-3.5 py-2 rounded-xl text-[14px] font-semibold text-[#FF8A3D] disabled:text-[#8C867F] hover:bg-[#1C1F24] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>

        {state.active && !state.takenOver && (
          <div className="flex items-center gap-1 pt-1">
            {!state.textOnly && (
              <BarButton
                icon={<Captions className="w-5 h-5" />}
                label="Captions"
                active={showCaptions}
                onClick={() => setShowCaptions((v) => !v)}
              />
            )}
            <BarButton
              icon={state.textOnly ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              label={state.textOnly ? 'Start voice' : 'Text only'}
              onClick={onToggleTextOnly}
            />
            {!state.textOnly && (
              <BarButton
                icon={state.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                label={state.muted ? 'Unmute' : 'Mute'}
                active={state.muted}
                onClick={onToggleMute}
              />
            )}
            <BarButton
              icon={<Camera className="w-5 h-5" />}
              label="Camera"
              onClick={() => onNavigate('CAMERA')}
            />
          </div>
        )}
      </footer>
    </div>
  );
}
