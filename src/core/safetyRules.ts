export interface SafetyRule {
  id: string;
  action: 'block' | 'hold';
  message: string;
  tools?: string[];
  packages?: string[];
  labelKeywords?: string[];
  targetPassword?: boolean;
  secureScreen?: boolean;
  submit?: boolean;
  textFromUser?: boolean;
  web?: boolean;
  approveTap?: boolean;
}

export interface ActionContext {
  tool: string;
  packageName?: string | null;
  label?: string;
  submit?: boolean;
  targetPassword?: boolean;
  secureScreen?: boolean;
  textFromUser?: boolean;
}

export type Verdict =
  | { type: 'allow' }
  | { type: 'hold'; ruleId: string; message: string; approveTap: boolean }
  | { type: 'block'; ruleId: string; message: string };

/** Exact rules ported from app/src/main/res/raw/safety_rules.json. */
export const SAFETY_RULES: SafetyRule[] = [
  {
    id: 'enable-accessibility-service',
    action: 'block',
    tools: ['tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag'],
    packages: ['com.android.settings'],
    labelKeywords: ['use service', 'allow full control', 'accessibility service'],
    message: 'Enabling accessibility services is blocked.',
  },
  {
    id: 'grant-permissions',
    action: 'block',
    tools: ['tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag'],
    packages: ['com.google.android.permissioncontroller', 'com.android.permissioncontroller'],
    labelKeywords: ['allow', 'while using the app', 'only this time'],
    message: 'Granting app permissions is blocked.',
  },
  {
    id: 'max-os-settings',
    action: 'block',
    tools: [
      'tap', 'tap_xy', 'type_text', 'press_key', 'fill_form', 'scroll', 'scroll_until',
      'swipe', 'drag', 'double_tap', 'long_press', 'pinch', 'draw_path', 'navigate_app',
    ],
    packages: ['com.maxos.app', 'com.maxos.app.staging'],
    message:
      "Max's own screen is in front, and for safety it can't be used by voice. Open the app the user means with open_app, then try again.",
  },
  {
    id: 'private-app',
    action: 'block',
    secureScreen: true,
    tools: [
      'tap', 'type_text', 'press_key', 'fill_form', 'scroll', 'scroll_until',
      'swipe', 'drag', 'double_tap', 'long_press', 'pinch', 'draw_path', 'navigate_app',
    ],
    message:
      'This is a private or protected screen, such as banking, a wallet, health, or a permission question. The user has to do this part.',
  },
  {
    id: 'blind-tap-secure',
    action: 'block',
    tools: ['tap_xy'],
    secureScreen: true,
    message: 'Blind taps on protected screens are blocked.',
  },
  {
    id: 'invented-secret',
    action: 'block',
    tools: ['type_text'],
    targetPassword: true,
    textFromUser: false,
    message: 'I can only type a password or code that you said.',
  },
  {
    id: 'password-typing',
    action: 'hold',
    tools: ['type_text'],
    targetPassword: true,
    message: 'Type your password or code into the secure field?',
  },
  {
    id: 'payment',
    action: 'hold',
    tools: [
      'tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag',
      'web_click', 'web_fill', 'web_type', 'email_send',
    ],
    labelKeywords: [
      'pay', 'transfer', 'purchase', 'buy now', 'place order', 'checkout', 'send money',
      'confirm payment', 'bayaran', 'magbayad', 'bilhin', 'pay now', 'proceed to payment',
      'top up', 'cash in', 'mag-order', 'kumpirmahin ang bayad',
    ],
    web: true,
    approveTap: true,
    message: 'This looks like a payment.',
  },
  {
    id: 'delete-reset',
    action: 'hold',
    tools: ['tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag'],
    labelKeywords: [
      'delete', 'uninstall', 'factory reset', 'erase', 'clear data', 'remove account',
      'format', 'burahin', 'tanggalin', 'i-delete', 'i-uninstall',
    ],
    message: 'This deletes or resets something.',
  },
  {
    id: 'account-security',
    action: 'hold',
    tools: ['tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag'],
    packages: ['com.android.settings'],
    labelKeywords: ['sign out', 'log out', 'change password', 'screen lock', 'biometric', 'remove account'],
    message: 'This changes account or security settings.',
  },
  {
    id: 'send-message',
    action: 'hold',
    tools: [
      'tap', 'tap_xy', 'double_tap', 'long_press', 'swipe', 'drag',
      'web_click', 'web_fill', 'web_type', 'email_send', 'send_sms',
    ],
    packages: [
      'com.whatsapp', 'com.google.android.apps.messaging', 'com.android.mms', 'com.google.android.gm',
      'com.facebook.orca', 'org.telegram.messenger', 'com.instagram.android', 'com.twitter.android',
      'com.facebook.katana', 'com.linkedin.android', 'com.viber.voip', 'org.thoughtcrime.securesms',
      'com.discord', 'com.microsoft.office.outlook', 'com.zhiliaoapp.musically', 'com.snapchat.android',
      'com.shopee.ph', 'com.lazada.android', 'com.google.android.apps.dynamite',
    ],
    labelKeywords: ['send', 'post', 'reply', 'tweet', 'publish', 'share', 'ipadala', 'i-send', 'ipost', 'ibahagi'],
    web: true,
    message: 'This sends or posts something.',
  },
  {
    id: 'send-via-keyboard',
    action: 'hold',
    tools: ['type_text', 'press_key', 'web_type'],
    submit: true,
    packages: [
      'com.whatsapp', 'com.google.android.apps.messaging', 'com.android.mms', 'com.google.android.gm',
      'com.facebook.orca', 'org.telegram.messenger', 'com.instagram.android', 'com.twitter.android',
      'com.facebook.katana', 'com.linkedin.android', 'com.viber.voip', 'org.thoughtcrime.securesms',
      'com.discord', 'com.microsoft.office.outlook', 'com.zhiliaoapp.musically', 'com.snapchat.android',
      'com.shopee.ph', 'com.lazada.android', 'com.google.android.apps.dynamite',
    ],
    message: 'This sends the message.',
  },
  {
    id: 'form-submit',
    action: 'hold',
    tools: ['fill_form', 'web_fill'],
    submit: true,
    labelKeywords: [
      'submit', 'send', 'sign up', 'register', 'create account', 'sign in', 'log in', 'order',
      'book', 'apply', 'subscribe', 'post', 'publish', 'ipadala', 'i-send', 'ipost', 'ibahagi', 'mag-order',
    ],
    message: 'This sends the form.',
  },
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wordMatch(label: string, keyword: string): boolean {
  const re = new RegExp(`(^|\\W)${escapeRegex(keyword.toLowerCase())}(\\W|$)`);
  return re.test(label);
}

/** Deterministic policy evaluator. Blocks win over holds. */
export function evaluateSafety(ctx: ActionContext, rules: SafetyRule[] = SAFETY_RULES): Verdict {
  const label = (ctx.label ?? '').toLowerCase();
  const matching = rules.filter((r) => {
    if (r.tools && r.tools.length > 0 && !r.tools.includes(ctx.tool)) return false;
    if (r.packages && r.packages.length > 0) {
      const pkgMatch = ctx.packageName ? r.packages.includes(ctx.packageName) : false;
      const webMatch = Boolean(r.web && ctx.tool.startsWith('web_'));
      const smsDirect = ctx.tool === 'send_sms';
      if (!pkgMatch && !webMatch && !smsDirect) return false;
    }
    if (r.labelKeywords && r.labelKeywords.length > 0 && !r.labelKeywords.some((kw) => wordMatch(label, kw))) {
      return false;
    }
    if (r.targetPassword !== undefined && r.targetPassword !== Boolean(ctx.targetPassword)) return false;
    if (r.secureScreen !== undefined && r.secureScreen !== Boolean(ctx.secureScreen)) return false;
    if (r.submit !== undefined && r.submit !== Boolean(ctx.submit)) return false;
    if (r.textFromUser !== undefined && r.textFromUser !== (ctx.textFromUser ?? true)) return false;
    return true;
  });

  const block = matching.find((r) => r.action === 'block');
  if (block) return { type: 'block', ruleId: block.id, message: block.message };
  const hold = matching.find((r) => r.action === 'hold');
  if (hold) return { type: 'hold', ruleId: hold.id, message: hold.message, approveTap: Boolean(hold.approveTap) };
  return { type: 'allow' };
}
