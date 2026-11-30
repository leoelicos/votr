import { Form, Link, useNavigation, useSearchParams } from 'react-router';
import type { Route } from './+types/home';
import { MatchupCard } from '~/components/MatchupCard';
import { PlusIcon, SearchIcon } from '~/components/icons';
import { getDb } from '~/lib/db.server';
import { pageTitle, TAGLINE } from '~/lib/meta';
import { getStats, listMatchups } from '~/lib/queries.server';
import { parseSort, type SortKey } from '~/lib/validation';

export function meta() {
  return [
    { title: pageTitle() },
    {
      name: 'description',
      content:
        'Votr settles tech debates. Pit two technologies against each other, vote, and watch the results move live.',
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 60);
  const sort = parseSort(url.searchParams.get('sort'));
  const db = await getDb();
  const [matchups, stats] = await Promise.all([listMatchups(db, { q, sort }), getStats(db)]);
  return { matchups, stats, q, sort };
}

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'hot', label: 'Most votes' },
  { key: 'new', label: 'Newest' },
  { key: 'close', label: 'Close calls' },
];

export default function Home({ loaderData }: Route.ComponentProps) {
  const { matchups, stats, q, sort } = loaderData;
  const [params] = useSearchParams();
  const navigation = useNavigation();
  const searching = navigation.state === 'loading' && navigation.location.pathname === '/';
  const nf = new Intl.NumberFormat('en-AU');

  const sortHref = (key: SortKey) => {
    const next = new URLSearchParams(params);
    if (key === 'hot') next.delete('sort');
    else next.set('sort', key);
    const s = next.toString();
    return s ? `/?${s}` : '/';
  };

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <p className="eyebrow">Tech Matchup, reborn</p>
          <h1 id="hero-title" className="hero__title">
            Pick a side. <span className="hero__accent">Settle it.</span>
          </h1>
          <p className="hero__lede">
            {TAGLINE} Endless threads, zero answers: put two technologies head to head and let the
            votes decide.
          </p>
          <div className="hero__actions">
            <Link to="/new" className="button button--large">
              <PlusIcon />
              Start a matchup
            </Link>
            <a href="#matchups" className="button button--ghost button--large">
              Vote on one
            </a>
          </div>
          <dl className="stats">
            <div>
              <dt>Matchups</dt>
              <dd>{nf.format(stats.matchups)}</dd>
            </div>
            <div>
              <dt>Votes cast</dt>
              <dd>{nf.format(stats.votes)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="matchups" className="container section" aria-labelledby="matchups-title">
        <div className="section__head">
          <h2 id="matchups-title">Matchups</h2>
          <Form method="get" role="search" className="search" aria-label="Matchups">
            {sort !== 'hot' ? <input type="hidden" name="sort" value={sort} /> : null}
            <label htmlFor="q" className="visually-hidden">
              Search by technology
            </label>
            <SearchIcon className="search__icon" />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              key={q}
              placeholder="Search by tech, e.g. React"
              autoComplete="off"
              maxLength={60}
            />
            <button type="submit" className="button button--small">
              Search
            </button>
          </Form>
        </div>

        <nav aria-label="Sort matchups" className="sort-tabs">
          {SORTS.map(({ key, label }) => (
            <Link
              key={key}
              to={sortHref(key)}
              className="sort-tabs__tab"
              aria-current={sort === key ? 'page' : undefined}
              preventScrollReset
            >
              {label}
            </Link>
          ))}
        </nav>

        <p className="visually-hidden" role="status">
          {searching
            ? 'Loading matchups'
            : `${matchups.length} ${matchups.length === 1 ? 'matchup' : 'matchups'}${q ? ` matching ${q}` : ''}`}
        </p>

        {matchups.length ? (
          <ul className="matchup-grid" aria-busy={searching}>
            {matchups.map((m) => (
              <MatchupCard key={m.id} matchup={m} />
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p className="empty__title">
              {q ? `No matchups with “${q}” yet.` : 'No matchups yet.'}
            </p>
            <p>Be the one who starts the argument.</p>
            <Link to="/new" className="button">
              <PlusIcon />
              Start a matchup
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
