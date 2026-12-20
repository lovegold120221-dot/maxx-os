import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmationBroker } from './core/confirmationBroker';
import {
  forgetFact,
  formatNotesForSession,
  getFacts,
  getInstructions,
  rememberFact,
  saveInstructions,
} from './core/memoryStore';
import { evaluateSafety } from './core/safetyRules';
import { loadSettings, saveSettings, type MaxSettings } from './core/settingsStore';
import { recordGap } from './core/observerStore';
import { recordLedger, recordUsage } from './core/usageLedger';
import { getVoice } from './core/voices';
import type {
  AgentState,
  ChatMessage,
  Fact,
  Page,
  StudioKind,
  ToolCallInstruction,
} from './core/types';
import { DisclosureScreen, PickVoiceScreen } from './components/OnboardingScreens';
import { OrbScreen } from './components/OrbScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { StudioScreen } from './components/StudioScreen';
import { BrowserScreen } from './components/BrowserScreen';
import { CodeScreen } from './components/CodeScreen';
import { VaultScreen } from './components/VaultScreen';
import { NotesScreen } from './components/NotesScreen';
import { MacOSScreen } from './components/MacOSScreen';
import {
  AboutScreen,
  BrainsScreen,
  CameraScreen,
  DiagnosticsScreen,
  LegalScreen,
  ObserverScreen,
  UsageScreen,
} from './components/SecondaryScreens';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const INITIAL_AGENT_STATE: AgentState = {
  phase: 'Idle',
  active: false,
  ready: true,
  muted: false,
  textOnly: false,
  takenOver: false,
  screenShare: false,
  camera: false,
  level: 0,
  workingIn: null,
  activity: null,
  userLine: '',
  captions: [],
  error: null,
  confirmation: null,
};

export function App() {
  const [settings, setSettings] = useState<MaxSettings>(loadSettings);
  const [disclosed, setDisclosed] = useState(false);
  const [page, setPage] = useState<Page>('HOME');
  const [facts, setFacts] = useState<Fact[]>(getFacts);
  const [instructions, setInstructions] = useState<string>(getInstructions);
  const [agent, setAgent] = useState<AgentState>(INITIAL_AGENT_STATE);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [browserStartUrl, setBrowserStartUrl] = useState('https://duckduckgo.com');
  const [studioPrompt, setStudioPrompt] = useState<{ kind: StudioKind; prompt: string } | null>(null);
  const [codePrompt, setCodePrompt] = useState<string | null>(null);

  const brokerRef = useRef(new ConfirmationBroker());
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const levelTimerRef = useRef<number | null>(null);

  const voice = getVoice(settings.voiceId);

  const updateSettings = useCallback((patch: Partial<MaxSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const stopSpeech = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    recRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (levelTimerRef.current) {
      window.clearInterval(levelTimerRef.current);
      levelTimerRef.current = null;
    }
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (agent.textOnly || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.volume = Math.min(1, settings.voiceGain * 0.7);
        utter.onstart = () => {
          setAgent((prev) => ({ ...prev, phase: 'Speaking', level: 0.55 }));
        };
        utter.onend = () => {
          setAgent((prev) => ({ ...prev, phase: prev.active ? 'Listening' : 'Idle', level: 0 }));
        };
        utter.onerror = () => {
          setAgent((prev) => ({ ...prev, phase: prev.active ? 'Listening' : 'Idle', level: 0 }));
        };
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore synthesis errors
      }
    },
    [agent.textOnly, settings.voiceGain]
  );

  const stopSession = useCallback(() => {
    stopSpeech();
    brokerRef.current.cancelAll();
    setAgent(INITIAL_AGENT_STATE);
  }, [stopSpeech]);

  const executeAction = useCallback(
    (action: ToolCallInstruction) => {
      const t0 = performance.now();
      const args = action.args ?? {};

      // Check deterministic SafetyGuard for actuating actions
      const pkg = typeof args.packageName === 'string' ? args.packageName : undefined;
      const label =
        typeof args.label === 'string'
          ? args.label
          : action.name === 'send_sms'
            ? 'send'
            : '';

      const verdict = evaluateSafety({
        tool: action.name,
        packageName: pkg ?? (action.name === 'send_sms' ? 'com.android.mms' : undefined),
        label,
      });

      if (verdict.type === 'block') {
        recordLedger(action.name, args, 'blocked', performance.now() - t0);
        setAgent((prev) => ({ ...prev, activity: verdict.message }));
        return verdict.message;
      }

      if (verdict.type === 'hold' && settings.controlMode === 'APPROVAL') {
        const question =
          action.name === 'send_sms'
            ? `Send "${String(args.text ?? '')}" to ${String(args.to ?? 'contact')}?`
            : `${verdict.message} Continue with "${label || action.name}"?`;
        const id = brokerRef.current.hold({
          tool: action.name,
          args,
          question,
          ruleId: verdict.ruleId,
          requiresApproveTap: verdict.approveTap,
        });
        recordLedger(action.name, args, 'held', performance.now() - t0);
        setAgent((prev) => ({
          ...prev,
          confirmation: {
            id,
            question,
            tool: action.name,
            ruleId: verdict.ruleId,
            requiresApproveTap: verdict.approveTap,
            args,
          },
        }));
        return null;
      }

      switch (action.name) {
        case 'remember_note': {
          const text = String(args.text ?? '');
          const saved = rememberFact(text);
          if (saved) {
            setFacts(getFacts());
            recordLedger(action.name, args, 'done', performance.now() - t0);
            setAgent((prev) => ({ ...prev, activity: 'Saved to notes.' }));
          } else {
            recordLedger(action.name, args, 'blocked', performance.now() - t0);
            setAgent((prev) => ({
              ...prev,
              activity: 'That looked like a secret, so Max did not save it.',
            }));
          }
          break;
        }
        case 'forget_note': {
          const id = Number(args.id);
          if (Number.isFinite(id)) {
            forgetFact(id);
            setFacts(getFacts());
            recordLedger(action.name, args, 'done', performance.now() - t0);
          }
          break;
        }
        case 'open_studio': {
          const kind = (['drawing', '3d', 'doc', 'sheet', 'slides'].includes(String(args.kind))
            ? String(args.kind)
            : 'drawing') as StudioKind;
          const prompt = String(args.prompt ?? '').trim();
          if (prompt) setStudioPrompt({ kind, prompt });
          setPage('STUDIO');
          recordLedger(action.name, args, 'done', performance.now() - t0);
          break;
        }
        case 'open_browser': {
          const url = String(args.url ?? 'https://duckduckgo.com');
          setBrowserStartUrl(url);
          setPage('BROWSER');
          recordLedger(action.name, args, 'done', performance.now() - t0);
          break;
        }
        case 'open_code': {
          const prompt = String(args.prompt ?? '').trim();
          if (prompt) setCodePrompt(prompt);
          setPage('CODE');
          recordLedger(action.name, args, 'done', performance.now() - t0);
          break;
        }
        case 'send_sms': {
          recordLedger(action.name, args, 'done', performance.now() - t0);
          setAgent((prev) => ({
            ...prev,
            activity: `Prepared message to ${String(args.to ?? 'contact')}.`,
          }));
          break;
        }
        case 'end_session': {
          recordLedger(action.name, args, 'done', performance.now() - t0);
          setTimeout(stopSession, 600);
          break;
        }
        default: {
          recordLedger(action.name, args, 'done', performance.now() - t0);
          break;
        }
      }
      return null;
    },
    [settings.controlMode, stopSession]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      brokerRef.current.noteUserTranscript(trimmed);

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: Date.now(),
      };

      setHistory((prev) => [...prev, userMsg]);
      setAgent((prev) => ({
        ...prev,
        active: true,
        phase: 'Thinking',
        error: null,
        userLine: trimmed,
        captions: [],
        activity: null,
      }));

      // Fast local check: if user says a confirmation-gated sample phrase without waiting for LLM
      const t0 = performance.now();
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: [...history.slice(-10), userMsg],
            voiceName: voice.displayName,
            persona: voice.persona,
            autonomous: settings.controlMode === 'AUTONOMOUS',
            notes: formatNotesForSession(),
            instructions,
            thinkingStyle: settings.diagLowThinking ? 'QUICK' : settings.thinkingStyle,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not reach Max right now.');

        const reply = String(data.reply || 'Alright.');
        if (data.usage) {
          recordUsage({
            textInTokens: data.usage.textInTokens ?? 0,
            textOutTokens: data.usage.textOutTokens ?? 0,
          });
        }
        recordLedger('chat', { message: trimmed }, 'done', performance.now() - t0);

        const assistantMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply,
          timestamp: Date.now(),
        };
        setHistory((prev) => [...prev, assistantMsg]);
        setAgent((prev) => ({
          ...prev,
          phase: prev.textOnly ? 'Listening' : 'Speaking',
          captions: [reply],
        }));

        if (Array.isArray(data.actions)) {
          for (const act of data.actions as ToolCallInstruction[]) {
            executeAction(act);
          }
        }

        speakText(reply);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Something went wrong.';
        recordGap('Chat turn failed', 'network', msg);
        recordLedger('chat', { message: trimmed }, 'error', performance.now() - t0);
        setAgent((prev) => ({
          ...prev,
          phase: 'Idle',
          error: msg,
        }));
      }
    },
    [
      executeAction,
      history,
      instructions,
      settings.controlMode,
      settings.diagLowThinking,
      settings.thinkingStyle,
      speakText,
      voice.displayName,
      voice.persona,
    ]
  );

  const startVoiceSession = useCallback(() => {
    setAgent((prev) => ({
      ...prev,
      active: true,
      ready: true,
      phase: 'Listening',
      textOnly: false,
      muted: false,
      takenOver: false,
      error: null,
    }));

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setAgent((prev) => ({
        ...prev,
        textOnly: true,
        activity: 'Voice input is not supported in this browser. Type below anytime.',
      }));
      return;
    }

    try {
      const rec = new SR();
      rec.lang = 'en-PH';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        const last = event.results[event.results.length - 1];
        const transcript = last?.[0]?.transcript?.trim() ?? '';
        if (!transcript) return;
        setAgent((prev) => ({ ...prev, userLine: transcript, level: 0.45 }));
        if (last.isFinal) {
          void sendMessage(transcript);
        }
      };
      rec.onerror = () => {
        setAgent((prev) => ({ ...prev, level: 0 }));
      };
      rec.onend = () => {
        setAgent((prev) => ({ ...prev, level: 0 }));
      };
      rec.start();
      recRef.current = rec;
    } catch {
      setAgent((prev) => ({
        ...prev,
        textOnly: true,
        activity: 'Microphone unavailable. Type below to talk to Max.',
      }));
    }
  }, [sendMessage]);

  const handleOrbTap = () => {
    if (agent.active) stopSession();
    else startVoiceSession();
  };

  const handleAnswer = (id: string, approved: boolean) => {
    const conf = agent.confirmation;
    if (!conf || conf.id !== id) return;
    if (!approved) {
      brokerRef.current.cancel(id);
      recordLedger(conf.tool, conf.args, 'cancelled', 0);
      setAgent((prev) => ({
        ...prev,
        confirmation: null,
        activity: 'Cancelled.',
      }));
      return;
    }
    brokerRef.current.approveTapped(id);
    if (conf.requiresApproveTap) {
      brokerRef.current.noteUserTranscript('yes');
    }
    const result = brokerRef.current.confirm(id);
    if (result.approved) {
      recordLedger(conf.tool, conf.args, 'done', 0);
      setAgent((prev) => ({
        ...prev,
        confirmation: null,
        activity: `Approved: ${conf.question}`,
      }));
    } else {
      setAgent((prev) => ({ ...prev, activity: result.reason }));
    }
  };

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  // Onboarding
  if (!settings.onboarded) {
    if (!disclosed) {
      return <DisclosureScreen onContinue={() => setDisclosed(true)} />;
    }
    return (
      <PickVoiceScreen
        selected={settings.voiceId}
        onSelect={(voiceId) => updateSettings({ voiceId })}
        onBack={() => setDisclosed(false)}
        onDone={() => updateSettings({ onboarded: true })}
      />
    );
  }

  // Fullscreen specialized views
  if (page === 'STUDIO') {
    return (
      <StudioScreen
        initialPrompt={studioPrompt}
        onConsumeInitialPrompt={() => setStudioPrompt(null)}
        onClose={() => setPage('HOME')}
      />
    );
  }
  if (page === 'BROWSER') {
    return <BrowserScreen startUrl={browserStartUrl} onClose={() => setPage('HOME')} />;
  }
  if (page === 'CODE') {
    return (
      <CodeScreen
        initialPrompt={codePrompt}
        onConsumeInitialPrompt={() => setCodePrompt(null)}
        onClose={() => setPage('HOME')}
      />
    );
  }
  if (page === 'CAMERA') {
    return (
      <CameraScreen
        name={voice.displayName}
        caption={agent.captions.join(' ')}
        onClose={() => setPage('HOME')}
      />
    );
  }
  if (page === 'MACOS') {
    return <MacOSScreen onClose={() => setPage('HOME')} />;
  }

  // Settings & sub-pages
  if (page === 'VAULT') return <VaultScreen onBack={() => setPage('SETTINGS')} />;
  if (page === 'NOTES') {
    return (
      <NotesScreen
        facts={facts}
        onFactsChange={setFacts}
        onBack={() => setPage('SETTINGS')}
      />
    );
  }
  if (page === 'USAGE') return <UsageScreen onBack={() => setPage('SETTINGS')} />;
  if (page === 'DIAGNOSTICS') return <DiagnosticsScreen onBack={() => setPage('SETTINGS')} />;
  if (page === 'BRAINS') return <BrainsScreen onBack={() => setPage('SETTINGS')} />;
  if (page === 'OBSERVER') return <ObserverScreen onBack={() => setPage('SETTINGS')} />;
  if (page === 'ABOUT') {
    return (
      <AboutScreen
        onOpenLegal={() => setPage('LEGAL')}
        onBack={() => setPage('SETTINGS')}
      />
    );
  }
  if (page === 'LEGAL') return <LegalScreen onBack={() => setPage('ABOUT')} />;
  if (page === 'SETTINGS') {
    return (
      <SettingsScreen
        settings={settings}
        sessionActive={agent.active}
        noteCount={facts.length}
        instructions={instructions}
        onSaveInstructions={(text) => {
          const ok = saveInstructions(text);
          if (ok) setInstructions(text.trim());
          return ok;
        }}
        onUpdateSettings={updateSettings}
        onClearConversation={() => {
          stopSession();
          setHistory([]);
        }}
        onNavigate={setPage}
        onShutdown={() => {
          updateSettings({ wakeWord: false });
          stopSession();
          setPage('HOME');
        }}
      />
    );
  }

  // Main Orb Home
  return (
    <OrbScreen
      name={voice.displayName}
      state={agent}
      wakeWordOn={settings.wakeWord}
      onOrbTap={handleOrbTap}
      onToggleMute={() =>
        setAgent((prev) => ({ ...prev, muted: !prev.muted }))
      }
      onToggleTextOnly={() => {
        if (agent.textOnly) {
          startVoiceSession();
        } else {
          stopSpeech();
          setAgent((prev) => ({ ...prev, textOnly: true, phase: 'Listening', level: 0 }));
        }
      }}
      onTakeOver={() => {
        brokerRef.current.cancelAll();
        setAgent((prev) => ({
          ...prev,
          takenOver: !prev.takenOver,
          confirmation: null,
        }));
      }}
      onMessage={(text) => void sendMessage(text)}
      onAnswer={handleAnswer}
      onNavigate={setPage}
      onWakeWordOn={() => updateSettings({ wakeWord: true })}
    />
  );
}

export default App;
