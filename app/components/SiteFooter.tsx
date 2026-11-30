export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>
          Votr began in 2022 as <em>Tech Matchup</em>, a MERN + GraphQL bootcamp app. Rebuilt in
          2026 with React Router, TypeScript and Postgres.
        </p>
        <p>
          <a href="https://github.com/leoelicos/votr">Source on GitHub</a>
          <span aria-hidden="true"> · </span>
          <a href="https://leowong.vercel.app">Made by Leo Wong</a>
        </p>
      </div>
    </footer>
  );
}
