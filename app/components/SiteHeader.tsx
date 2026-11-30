import { Link, NavLink } from 'react-router';
import type { Theme } from '~/lib/cookies.server';
import { LogoMark, PlusIcon } from './icons';
import { ThemeSwitch } from './ThemeSwitch';

export function SiteHeader({ theme }: { theme: Theme }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label="Votr home">
          <LogoMark className="brand__mark" />
          <span className="brand__word" aria-hidden="true">
            Votr
          </span>
        </Link>
        <nav aria-label="Main" className="site-nav">
          <NavLink to="/" end className="site-nav__link">
            Matchups
          </NavLink>
          <NavLink to="/new" className="button button--small">
            <PlusIcon />
            <span>
              New<span className="hide-narrow"> matchup</span>
            </span>
          </NavLink>
        </nav>
        <ThemeSwitch theme={theme} />
      </div>
    </header>
  );
}
