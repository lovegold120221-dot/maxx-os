export type AgentPhase =
  | 'Idle'
  | 'Connecting'
  | 'Listening'
  | 'Thinking'
  | 'Speaking'
  | 'Reconnecting'
  | 'Ending';

export type ControlMode = 'APPROVAL' | 'AUTONOMOUS';

export type ThinkingStyleId = 'QUICK' | 'BALANCED' | 'DEEP';

export type VoiceId = 'ZEUS' | 'ACHILLES' | 'MORPHEUS' | 'KIARA' | 'SAPPHIRE';

export type Page =
  | 'HOME'
  | 'SETTINGS'
  | 'USAGE'
  | 'NOTES'
  | 'ABOUT'
  | 'LEGAL'
  | 'DIAGNOSTICS'
  | 'STUDIO'
  | 'BROWSER'
  | 'CODE'
  | 'VAULT'
  | 'BRAINS'
  | 'OBSERVER'
  | 'CAMERA'
  | 'MACOS';

export interface PendingConfirmation {
  id: string;
  question: string;
  tool: string;
  ruleId: string;
  requiresApproveTap: boolean;
  args: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: number;
  toolNote?: string;
}

export interface AgentState {
  phase: AgentPhase;
  active: boolean;
  ready: boolean;
  muted: boolean;
  textOnly: boolean;
  takenOver: boolean;
  screenShare: boolean;
  camera: boolean;
  level: number;
  workingIn: string | null;
  activity: string | null;
  userLine: string;
  captions: string[];
  error: string | null;
  confirmation: PendingConfirmation | null;
}

export interface Fact {
  id: number;
  text: string;
}

export interface UsageStats {
  audioInTokens: number;
  audioOutTokens: number;
  textInTokens: number;
  textOutTokens: number;
  videoInTokens: number;
  estimatedCostUsd: number;
}

export interface LedgerEntry {
  id: string;
  timestamp: number;
  tool: string;
  argSummary: string;
  outcome: 'done' | 'blocked' | 'held' | 'error' | 'cancelled';
  durationMs: number;
}

export interface VaultEntry {
  id: string;
  label: string;
  username: string;
  appOrSite: string;
  secret: string;
  note?: string;
}

export interface HistoryEntry {
  url: string;
  title: string;
  timestamp: number;
}

export interface CodeFile {
  path: string;
  content: string;
}

export interface CodeProject {
  id: string;
  name: string;
  kind: 'web' | 'python' | 'other';
  files: CodeFile[];
  updatedAt: number;
}

export type StudioKind = 'drawing' | '3d' | 'image' | 'doc' | 'sheet' | 'slides';

export interface StudioItem {
  kind: StudioKind;
  spec: Record<string, unknown>;
  title: string;
}

export type GapStatus =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'VERIFIED'
  | 'DISMISSED';

export interface CapabilityRecord {
  id: string;
  title: string;
  category: string;
  status: GapStatus;
  occurrenceCount: number;
  lastDetectedAt: number;
  notes: string[];
}

export interface ToolCallInstruction {
  name: string;
  args: Record<string, unknown>;
}
