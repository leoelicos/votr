import { tally } from '~/lib/tally';

/**
 * Tug-of-war bar: side A fills from the left, side B from the right. Purely
 * visual (aria-hidden); every caller prints the same numbers as text.
 */
export function SplitBar({
  votes1,
  votes2,
  size = 'm',
}: {
  votes1: number;
  votes2: number;
  size?: 's' | 'm' | 'l';
}) {
  const t = tally(votes1, votes2);
  const a = t.total === 0 ? 50 : t.pct1;
  return (
    <div className={`split-bar split-bar--${size}`} aria-hidden="true">
      <span className="split-bar__a" style={{ inlineSize: `${a}%` }} />
      <span className="split-bar__b" style={{ inlineSize: `${100 - a}%` }} />
    </div>
  );
}
