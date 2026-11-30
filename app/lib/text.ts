export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Two-letter monogram for a tech's badge: "TypeScript" -> "TS", "Node.js" -> "No". */
export function monogram(name: string): string {
  const caps = name.replace(/[^A-Z]/g, '');
  if (caps.length >= 2) return caps.slice(0, 2);
  const letters = name.replace(/[^A-Za-z0-9]/g, '');
  if (!letters) return '?';
  return letters.charAt(0).toUpperCase() + letters.charAt(1).toLowerCase();
}

/** Stable hue (0-359) per name so each tech badge keeps its colour everywhere. */
export function hue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 360;
  return h;
}

export function timeAgo(date: Date | string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
  if (seconds < 45) return 'just now';
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, 'minute'],
    [3600, 'hour'],
    [86_400, 'day'],
    [2_592_000, 'month'],
    [31_536_000, 'year'],
  ];
  const fmt = new Intl.RelativeTimeFormat('en-AU', { numeric: 'auto' });
  let chosen: [number, Intl.RelativeTimeFormatUnit] = [60, 'minute'];
  for (const unit of units) if (seconds >= unit[0]) chosen = unit;
  return fmt.format(-Math.round(seconds / chosen[0]), chosen[1]);
}

/** Only allow same-site relative paths, never `//evil.com` or absolute URLs. */
export function safeRedirect(to: string | null | undefined, fallback = '/'): string {
  if (!to || !to.startsWith('/') || to.startsWith('//') || to.startsWith('/\\')) return fallback;
  return to;
}
