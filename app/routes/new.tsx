import { useEffect, useRef, useState } from 'react';
import { data, Form, Link, redirect, useNavigation } from 'react-router';
import type { Route } from './+types/new';
import { DiceIcon, SwapIcon } from '~/components/icons';
import { TechBadge } from '~/components/TechBadge';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import { createMatchup, listTechs } from '~/lib/queries.server';
import { parseCreateMatchup, type MatchupFieldErrors } from '~/lib/validation';

export function meta() {
  return [{ title: pageTitle('Start a matchup') }];
}

export async function loader() {
  return { techs: await listTechs(await getDb()) };
}

export async function action({ request }: Route.ActionArgs) {
  const form = Object.fromEntries(await request.formData());
  const parsed = parseCreateMatchup(form);
  if (!parsed.ok) {
    return data({ errors: parsed.errors, values: form }, { status: 422 });
  }
  const result = await createMatchup(await getDb(), parsed.tech1, parsed.tech2);
  if ('error' in result) {
    return data(
      { errors: { tech1: 'That technology is not in the catalogue.' }, values: form },
      { status: 422 },
    );
  }
  throw redirect(`/m/${result.id}?${result.created ? 'created' : 'existing'}=1`);
}

const LABELS = { tech1: 'Contender A', tech2: 'Contender B' } as const;

export default function NewMatchup({ loaderData, actionData }: Route.ComponentProps) {
  const { techs } = loaderData;
  const errors: MatchupFieldErrors = actionData?.errors ?? {};
  const navigation = useNavigation();
  const submitting = navigation.state !== 'idle' && navigation.formMethod === 'POST';
  const summaryRef = useRef<HTMLDivElement>(null);

  const initial = (key: 'tech1' | 'tech2') => {
    const v = actionData?.values?.[key];
    return typeof v === 'string' ? v : '';
  };
  const [tech1, setTech1] = useState(initial('tech1'));
  const [tech2, setTech2] = useState(initial('tech2'));
  const nameOf = (id: string) => techs.find((t) => String(t.id) === id)?.name;

  useEffect(() => {
    if (actionData?.errors) summaryRef.current?.focus();
  }, [actionData]);

  const groups = new Map<string, typeof techs>();
  for (const t of techs) groups.set(t.category, [...(groups.get(t.category) ?? []), t]);
  const errorKeys = (Object.keys(errors) as (keyof MatchupFieldErrors)[]).filter((k) => errors[k]);

  const surprise = () => {
    const a = techs[Math.floor(Math.random() * techs.length)];
    const pool = techs.filter((t) => t.id !== a?.id);
    const b = pool[Math.floor(Math.random() * pool.length)];
    if (a && b) {
      setTech1(String(a.id));
      setTech2(String(b.id));
    }
  };

  const select = (key: 'tech1' | 'tech2', value: string, set: (v: string) => void) => (
    <div className={`field field--${key}`}>
      <label htmlFor={key}>{LABELS[key]}</label>
      <select
        id={key}
        name={key}
        required
        value={value}
        onChange={(e) => set(e.currentTarget.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `${key}-error` : undefined}
      >
        <option value="">Choose a technology…</option>
        {[...groups].map(([category, items]) => (
          <optgroup key={category} label={category}>
            {items.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {errors[key] ? (
        <p id={`${key}-error`} className="field__error">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  const n1 = nameOf(tech1);
  const n2 = nameOf(tech2);

  return (
    <div className="container narrow">
      <p>
        <Link to="/" className="back-link">
          ← All matchups
        </Link>
      </p>
      <h1>Start a matchup</h1>
      <p className="lede">
        Choose two technologies. If that pair already exists, we'll take you straight to it.
      </p>

      {errorKeys.length ? (
        <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h2>Fix this to continue</h2>
          <ul>
            {errorKeys.map((k) => (
              <li key={k}>
                <a href={`#${k}`}>{errors[k]}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Form method="post" className="create-form" noValidate>
        <div className="create-form__pickers">
          {select('tech1', tech1, setTech1)}
          <div className="create-form__vs">
            <span className="vs-chip vs-chip--large" aria-hidden="true">
              vs
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => {
                setTech1(tech2);
                setTech2(tech1);
              }}
              aria-label="Swap contenders"
              title="Swap contenders"
            >
              <SwapIcon />
            </button>
          </div>
          {select('tech2', tech2, setTech2)}
        </div>

        <div className="preview" aria-live="polite">
          {n1 && n2 ? (
            n1 === n2 ? (
              <p>Pick two different technologies.</p>
            ) : (
              <p className="preview__line">
                <TechBadge name={n1} size="s" />
                <strong>{n1}</strong>
                <span className="preview__vs">vs</span>
                <strong>{n2}</strong>
                <TechBadge name={n2} size="s" />
              </p>
            )
          ) : (
            <p>Your matchup will appear here.</p>
          )}
        </div>

        <div className="create-form__actions">
          <button type="submit" className="button button--large" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create matchup'}
          </button>
          <button type="button" className="button button--ghost" onClick={surprise}>
            <DiceIcon />
            Surprise me
          </button>
        </div>
      </Form>
    </div>
  );
}
