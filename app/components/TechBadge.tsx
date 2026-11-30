import { hue, monogram } from '~/lib/text';

/** Monogram tile with a stable per-tech hue. Decorative: the name is always next to it. */
export function TechBadge({ name, size = 'm' }: { name: string; size?: 's' | 'm' | 'l' }) {
  return (
    <span
      className={`tech-badge tech-badge--${size}`}
      style={{ '--h': hue(name) } as React.CSSProperties}
      aria-hidden="true"
    >
      {monogram(name)}
    </span>
  );
}
