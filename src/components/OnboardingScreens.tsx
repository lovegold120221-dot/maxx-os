import { Wordmark, EmberMark } from './Brand';
import { Note, Section, VoicePicker } from './Parts';
import type { VoiceId } from '../core/types';

export function DisclosureContent() {
  return (
    <Section title="Your privacy">
      <p className="text-[16px] font-semibold text-[#F3EFE9]">
        Your messages, voice, custom instructions and the content you share with Max are processed by
        Google&apos;s Gemini API.
      </p>
      <Note>
        Type without a microphone. Voice starts after you tap the orb. A conversation ends when you
        say goodbye or after two idle minutes.
      </Note>
      <Note>
        The camera is sent only when you open it, for up to five minutes. What you ask Max to
        remember stays in local browser storage and is never saved if it looks like a password, OTP,
        card, or account number.
      </Note>
      <Note>
        Max Vault passwords and imported CSVs stay strictly in your browser and are never sent to
        any model.
      </Note>
    </Section>
  );
}

export function DisclosureScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <EmberMark size={72} />
          <Wordmark size={30} />
          <p className="text-[15px] text-[#B0AAA2] max-w-sm">
            Before we start, here is how Max handles your voice, notes, and privacy.
          </p>
        </div>
        <DisclosureContent />
        <button
          type="button"
          onClick={onContinue}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#FF8A3D] text-[#0B0C0E] font-semibold text-[15px] hover:bg-[#FFC48A] transition-colors cursor-pointer"
        >
          I understand, continue
        </button>
      </div>
    </div>
  );
}

export function PickVoiceScreen({
  selected,
  onSelect,
  onBack,
  onDone,
}: {
  selected: VoiceId;
  onSelect: (id: VoiceId) => void;
  onBack: () => void;
  onDone: () => void;
}) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl font-semibold text-[#F3EFE9]">Pick a voice</h1>
          <p className="text-[14px] text-[#B0AAA2]">
            Your assistant goes by this name and talks with its own personality.
          </p>
        </div>
        <VoicePicker selected={selected} onChange={onSelect} />
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="py-3 px-5 rounded-2xl border border-[#F3EFE9]/15 text-[#F3EFE9] text-[15px] font-medium hover:bg-[#1C1F24] transition-colors cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onDone}
            className="flex-1 py-3 px-6 rounded-2xl bg-[#FF8A3D] text-[#0B0C0E] font-semibold text-[15px] hover:bg-[#FFC48A] transition-colors cursor-pointer"
          >
            Start with Max
          </button>
        </div>
      </div>
    </div>
  );
}
