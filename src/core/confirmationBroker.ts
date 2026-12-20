export interface HeldAction {
  tool: string;
  args: Record<string, unknown>;
  question: string;
  ruleId: string;
  requiresApproveTap: boolean;
}

interface HeldRecord {
  action: HeldAction;
  heldAt: number;
  expiresAt: number;
  approveTapped: boolean;
}

const REMEMBER_RE =
  /remember|don'?t forget|keep in mind|take note|make a note|note that|save (that|this)|tandaan|alalahanin|itala|kalimutan/i;
const YES_RE = /(^|\W)(yes|yeah|yep|send it|go ahead|do it|oo|sige|tuloy)(\W|$)/i;
const NO_RE = /(^|\W)(no|nope|hindi|huwag|wag|don't|dont|cancel|stop|wait|teka)(\W|$)/i;

/**
 * Port of ConfirmationBroker.kt.
 * Confirmations expire after 30 s. Payments require both explicit yes and on-screen Approve tap.
 */
export class ConfirmationBroker {
  private held = new Map<string, HeldRecord>();
  private transcripts: Array<{ at: number; text: string }> = [];
  private counter = 0;

  constructor(
    private readonly clock: () => number = () => Date.now(),
    private readonly expiryMs = 30_000,
    private readonly transcriptWindowMs = 15_000
  ) {}

  hold(action: HeldAction): string {
    const id = `c${++this.counter}`;
    const now = this.clock();
    this.held.set(id, { action, heldAt: now, expiresAt: now + this.expiryMs, approveTapped: false });
    return id;
  }

  noteUserTranscript(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.transcripts.push({ at: this.clock(), text: trimmed.toLowerCase() });
    if (this.transcripts.length > 20) this.transcripts.shift();
  }

  userSaid(text: string, windowMs = 60_000): boolean {
    const t = text.toLowerCase().replace(/\s+/g, '');
    if (!t) return false;
    const now = this.clock();
    return this.transcripts.some((item) => now - item.at <= windowMs && item.text.replace(/\s+/g, '').includes(t));
  }

  userAskedToRemember(): boolean {
    const now = this.clock();
    return this.transcripts.some((item) => now - item.at <= 120_000 && REMEMBER_RE.test(item.text));
  }

  approveTapped(id: string): void {
    const rec = this.held.get(id);
    if (rec) rec.approveTapped = true;
  }

  cancel(id: string): void {
    this.held.delete(id);
  }

  cancelAll(): void {
    this.held.clear();
  }

  confirm(id: string): { approved: true; action: HeldAction } | { approved: false; reason: string } {
    const h = this.held.get(id);
    if (!h) return { approved: false, reason: 'Unknown or already used confirmation.' };
    const now = this.clock();
    if (now > h.expiresAt) {
      this.held.delete(id);
      return { approved: false, reason: 'That confirmation expired. Ask the user again.' };
    }
    const said = this.transcripts
      .filter((item) => item.at >= h.heldAt && now - item.at <= this.transcriptWindowMs)
      .map((item) => item.text)
      .join(' ');
    if (NO_RE.test(said)) {
      this.held.delete(id);
      return { approved: false, reason: 'The user declined.' };
    }
    const saidYes = YES_RE.test(said);
    const approved = h.action.requiresApproveTap ? saidYes && h.approveTapped : saidYes || h.approveTapped;
    if (!approved) {
      if (h.action.requiresApproveTap && !h.approveTapped) {
        return { approved: false, reason: 'Payments also need the user to tap Approve on screen.' };
      }
      return { approved: false, reason: 'No clear yes heard from the user yet.' };
    }
    this.held.delete(id);
    return { approved: true, action: h.action };
  }
}
