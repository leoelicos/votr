import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { data, Link, redirect, useFetcher, useRevalidator, useSearchParams } from 'react-router';
import type { Route } from './+types/matchup';
import { BoltIcon, CheckIcon, ShareIcon } from '~/components/icons';
import { SplitBar } from '~/components/SplitBar';
import { TechBadge } from '~/components/TechBadge';
import { ensureVoter, readVoter } from '~/lib/cookies.server';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import { castVote, findVote, getMatchup } from '~/lib/queries.server';
import { formatVotes, tally, verdict } from '~/lib/tally';
import { parseChoice, parseId } from '~/lib/validation';

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: pageTitle('Matchup not found') }];
  const { tech1, tech2 } = d.matchup;
  return [
    { title: pageTitle(`${tech1.name} vs ${tech2.name}`) },
    { name: 'description', content: `${tech1.name} or ${tech2.name}? Cast your vote on Votr.` },
  ];
}

async function load(id: number, voterId: string | null) {
  const db = await getDb();
  const matchup = await getMatchup(db, id);
  if (!matchup) throw data(null, { status: 404, statusText: 'Not Found' });
  const myVote = voterId ? await findVote(db, id, voterId) : null;
  return { matchup, myVote };
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const id = parseId(params.id);
  if (!id) throw data(null, { status: 404, statusText: 'Not Found' });
  return load(id, await readVoter(request));
}

export async function action({ request, params }: Route.ActionArgs) {
  const id = parseId(params.id);
  if (!id) throw data(null, { status: 404, statusText: 'Not Found' });
  const form = await request.formData();
  const choice = parseChoice(form.get('choice'));
  if (!choice) return data({ result: 'invalid' as const }, { status: 422 });
  const { voterId, setCookie } = await ensureVoter(request);
  const result = await castVote(await getDb(), id, voterId, choice);
  if (result === 'not-found') throw data(null, { status: 404, statusText: 'Not Found' });
  const headers = setCookie ? { 'Set-Cookie': setCookie } : undefined;
  // Without JavaScript this is a full page POST: redirect so the next GET carries
  // the (possibly new) voter cookie and a refresh can't re-submit.
  if (form.get('js') !== '1') throw redirect(`/m/${id}`, headers ? { headers } : undefined);
  return data({ result }, headers ? { headers } : undefined);
}

const noop = () => () => {};
/** false during SSR and for no-JS visitors, true once React has hydrated. */
function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Re-fetch the tally every few seconds while the tab is visible: "live-ish" results. */
function useLiveResults(enabled: boolean, everyMs = 4000) {
  const revalidator = useRevalidator();
  const ref = useRef(revalidator);
  useEffect(() => {
    ref.current = revalidator;
  });
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (document.visibilityState === 'visible' && ref.current.state === 'idle') {
        void ref.current.revalidate().then(() => setUpdatedAt(Date.now()));
      }
    };
    const timer = window.setInterval(tick, everyMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [enabled, everyMs]);
  return updatedAt;
}

export default function Matchup({ loaderData }: Route.ComponentProps) {
  const { matchup, myVote } = loaderData;
  const { tech1, tech2 } = matchup;
  const fetcher = useFetcher<typeof action>();
  const [params] = useSearchParams();
  const [peek, setPeek] = useState(params.has('results'));
  const [copied, setCopied] = useState(false);
  const hydrated = useHydrated();

  // Optimistic: show the vote the moment it is submitted.
  const pending = fetcher.formData ? parseChoice(fetcher.formData.get('choice')) : null;
  const choice = myVote ?? pending;
  const optimistic = pending && !myVote;
  const v1 = matchup.tech1Votes + (optimistic && pending === 1 ? 1 : 0);
  const v2 = matchup.tech2Votes + (optimistic && pending === 2 ? 1 : 0);
  const t = tally(v1, v2);
  const showResults = choice !== null || peek;
  const updatedAt = useLiveResults(showResults);

  const duplicate = fetcher.data?.result === 'duplicate';
  const announce =
    fetcher.state === 'idle' && fetcher.data?.result === 'counted' && choice
      ? `Vote counted for ${choice === 1 ? tech1.name : tech2.name}. ${tech1.name} ${t.pct1} percent, ${tech2.name} ${t.pct2} percent.`
      : duplicate
        ? 'You already voted on this matchup.'
        : '';

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    const text = `${tech1.name} vs ${tech2.name}: which side are you on?`;
    try {
      if (navigator.share) await navigator.share({ title: 'Votr', text, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Share sheet dismissed; nothing to do.
    }
  };

  const side = (n: 1 | 2) => {
    const tech = n === 1 ? tech1 : tech2;
    const votes = n === 1 ? v1 : v2;
    const pct = n === 1 ? t.pct1 : t.pct2;
    const mine = choice === n;
    const winning = t.leader === n;
    return (
      <div className={`arena__side arena__side--${n === 1 ? 'a' : 'b'}${mine ? ' is-mine' : ''}`}>
        <TechBadge name={tech.name} size="l" />
        <h2 className="arena__name">{tech.name}</h2>
        {showResults ? (
          <p className="arena__result">
            <span className="arena__pct">{t.total ? `${pct}%` : '–'}</span>
            <span className="arena__votes">{formatVotes(votes)}</span>
            {mine ? (
              <span className="tag tag--mine">
                <CheckIcon /> Your pick
              </span>
            ) : winning ? (
              <span className="tag">Leading</span>
            ) : null}
          </p>
        ) : (
          <button
            type="submit"
            name="choice"
            value={n}
            className="vote-button"
            disabled={fetcher.state !== 'idle'}
          >
            Vote {tech.name}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="container">
      <p>
        <Link to="/" className="back-link">
          ← All matchups
        </Link>
      </p>

      {params.has('created') ? (
        <p className="notice" role="status">
          Matchup created. Cast the first vote, then share it.
        </p>
      ) : params.has('existing') ? (
        <p className="notice" role="status">
          That matchup already exists, so here it is. Make your vote count.
        </p>
      ) : null}

      <h1 className="matchup-title">
        {tech1.name} <span className="matchup-title__vs">vs</span> {tech2.name}
      </h1>
      <p className="lede">
        {showResults ? verdict(tech1.name, tech2.name, t) : 'Which side are you on? One vote each.'}
      </p>

      <fetcher.Form method="post" className="arena" aria-label="Vote">
        {hydrated ? <input type="hidden" name="js" value="1" /> : null}
        {side(1)}
        <span className="vs-chip vs-chip--huge" aria-hidden="true">
          vs
        </span>
        {side(2)}
      </fetcher.Form>

      {showResults ? (
        <section className="results" aria-labelledby="results-title">
          <div className="results__head">
            <h2 id="results-title">Results</h2>
            <p className="live" title="Results refresh automatically every few seconds">
              <span className="live__dot" aria-hidden="true" />
              Live
              <span className="visually-hidden">
                {updatedAt ? ', updated automatically' : ', updates automatically'}
              </span>
            </p>
          </div>
          <SplitBar votes1={v1} votes2={v2} size="l" />
          <p className="results__legend">
            <span>
              <span className="swatch swatch--a" aria-hidden="true" />
              {tech1.name} {t.total ? `${t.pct1}%` : ''}
            </span>
            <span className="results__total">{formatVotes(t.total)}</span>
            <span>
              {tech2.name} {t.total ? `${t.pct2}%` : ''}
              <span className="swatch swatch--b" aria-hidden="true" />
            </span>
          </p>
          {choice === null ? (
            <p className="results__note">
              You're peeking.{' '}
              <button type="button" className="link-button" onClick={() => setPeek(false)}>
                Hide results and vote
              </button>
            </p>
          ) : (
            <p className="results__note">
              Thanks for voting. Each browser gets one vote per matchup.
            </p>
          )}
        </section>
      ) : (
        <p className="peek">
          <button type="button" className="link-button" onClick={() => setPeek(true)}>
            Just show me the results
          </button>
        </p>
      )}

      <div className="share-row">
        <button type="button" className="button button--ghost" onClick={share}>
          {copied ? <CheckIcon /> : <ShareIcon />}
          {copied ? 'Link copied' : 'Share this matchup'}
        </button>
        <Link to="/new" className="button button--ghost">
          <BoltIcon />
          Start another
        </Link>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
