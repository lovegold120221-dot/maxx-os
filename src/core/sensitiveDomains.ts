/** Exact list from app/src/main/res/raw/sensitive_domains.json. */
export const SENSITIVE_DOMAINS: string[] = [
  'bank', 'bpi', 'bdo', 'metrobank', 'seabank', 'gotyme', 'tonik', 'rcbc', 'pnb', 'landbank', 'unionbank',
  'gcash', 'maya', 'paymaya', 'paypal', 'venmo', 'revolut', 'coinbase', 'binance', 'philhealth', 'sss',
  'pagibig', 'egov', 'gov.ph', 'health', 'hospital', 'clinic',
];

export function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function normalizeAddress(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'https://duckduckgo.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed) && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
}

export function isSensitiveUrl(url: string): boolean {
  const host = hostOf(url);
  if (!host) return false;
  return SENSITIVE_DOMAINS.some((domain) => host.includes(domain));
}
