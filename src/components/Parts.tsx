import { ChevronLeft, ChevronRight, Check, Play, Square } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { VOICES } from '../core/voices';
import type { VoiceId } from '../core/types';

export function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-2 py-2 min-w-0">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-[#F3EFE9] hover:bg-[#1C1F24] transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F3EFE9] min-w-0 break-words">
        {title}
      </h1>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="max-card p-4 sm:p-5 space-y-3.5 overflow-hidden">
      <h2 className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#8C867F] break-words">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function LinkRow({
  title,
  value,
  onClick,
}: {
  title: string;
  value?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[48px] flex items-center gap-3 text-left py-1.5 rounded-xl hover:bg-[#1C1F24]/70 px-2 transition-colors cursor-pointer min-w-0 overflow-hidden"
    >
      <span className="flex-1 min-w-0 text-[16px] text-[#F3EFE9] break-words">{title}</span>
      {value && (
        <span className="max-w-[52%] min-w-0 text-right text-[14px] text-[#B0AAA2] break-words leading-snug">
          {value}
        </span>
      )}
      <ChevronRight className="w-4 h-4 text-[#8C867F] shrink-0" />
    </button>
  );
}

export function SwitchRow({
  title,
  checked,
  onChange,
}: {
  title: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="w-full flex items-center justify-between gap-4 py-1 cursor-pointer select-none min-w-0">
      <span className="flex-1 min-w-0 text-[16px] text-[#F3EFE9] break-words">{title}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors duration-200 cursor-pointer shrink-0 ${
          checked ? 'bg-[#FF8A3D]' : 'bg-[#2A2E35]'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-[#0B0C0E] transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0 bg-[#B0AAA2]'
          }`}
        />
      </button>
    </label>
  );
}

export function Note({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`text-[13px] leading-relaxed text-[#B0AAA2] break-words [overflow-wrap:anywhere] ${className}`}>
      {children}
    </p>
  );
}

export function BarButton({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl transition-colors cursor-pointer overflow-hidden ${
        active
          ? 'text-[#FF8A3D] bg-[#FF8A3D]/10'
          : 'text-[#B0AAA2] hover:bg-[#1C1F24] hover:text-[#F3EFE9]'
      }`}
    >
      {icon}
      <span className="text-[12px] font-medium max-w-full truncate">{label}</span>
    </button>
  );
}

export function VoicePicker({
  selected,
  disabled,
  onChange,
}: {
  selected: VoiceId;
  disabled?: boolean;
  onChange: (id: VoiceId) => void;
}) {
  const [playingId, setPlayingId] = useState<VoiceId | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePreview = (id: VoiceId, url: string) => {
    if (playingId === id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingId(id);
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
  };

  return (
    <div className="space-y-2">
      {VOICES.map((v) => {
        const isSelected = v.id === selected;
        const isPlaying = v.id === playingId;
        return (
          <div
            key={v.id}
            className={`flex items-center gap-3 p-3 rounded-2xl border transition-colors ${
              isSelected
                ? 'bg-[#1C1F24] border-[#FF8A3D]/60'
                : 'bg-[#0B0C0E]/50 border-[#F3EFE9]/10 hover:border-[#F3EFE9]/20'
            }`}
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(v.id)}
              className="flex-1 min-w-0 text-left cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[16px] font-semibold text-[#F3EFE9] break-words">
                  {v.displayName}
                </span>
                {isSelected && <Check className="w-4 h-4 text-[#FF8A3D] shrink-0" />}
              </div>
              <div className="text-[13px] text-[#B0AAA2] break-words">{v.vibe}</div>
            </button>
            <button
              type="button"
              aria-label={isPlaying ? `Stop ${v.displayName} sample` : `Play ${v.displayName} sample`}
              onClick={() => togglePreview(v.id, v.previewUrl)}
              className="w-10 h-10 rounded-full bg-[#15171B] border border-[#F3EFE9]/15 flex items-center justify-center text-[#FF8A3D] hover:bg-[#2A2E35] transition-colors cursor-pointer shrink-0"
            >
              {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
          </div>
        );
      })}
      {disabled && <Note>End the current session to switch voices.</Note>}
    </div>
  );
}
