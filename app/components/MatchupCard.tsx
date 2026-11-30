import { Link } from 'react-router';
import type { MatchupView } from '~/lib/queries.server';
import { formatVotes, tally } from '~/lib/tally';
import { SplitBar } from './SplitBar';
import { TechBadge } from './TechBadge';

export function MatchupCard({ matchup }: { matchup: MatchupView }) {
  const { tech1, tech2, tech1Votes, tech2Votes } = matchup;
  const t = tally(tech1Votes, tech2Votes);
  const close = t.total > 0 && t.margin <= 10;
  return (
    <li className="matchup-card">
      <Link to={`/m/${matchup.id}`} className="matchup-card__link">
        <span className="matchup-card__sides">
          <span className="matchup-card__side matchup-card__side--a">
            <TechBadge name={tech1.name} size="s" />
            <span className="matchup-card__name">{tech1.name}</span>
          </span>
          <span className="vs-chip">vs</span>
          <span className="matchup-card__side matchup-card__side--b">
            <span className="matchup-card__name">{tech2.name}</span>
            <TechBadge name={tech2.name} size="s" />
          </span>
        </span>
        <SplitBar votes1={tech1Votes} votes2={tech2Votes} size="s" />
        <span className="matchup-card__meta">
          <span>{t.total ? `${t.pct1}%` : '–'}</span>
          <span className="matchup-card__total">
            {formatVotes(t.total)}
            {close ? <span className="tag">Close call</span> : null}
          </span>
          <span>{t.total ? `${t.pct2}%` : '–'}</span>
        </span>
      </Link>
    </li>
  );
}
