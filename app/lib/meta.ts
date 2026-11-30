export const SITE = 'Votr';
export const TAGLINE = 'Settle tech debates, one vote at a time.';

export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE}` : `${SITE} · ${TAGLINE}`;
}
