import { index, prefix, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('new', 'routes/new.tsx'),
  route('m/:id', 'routes/matchup.tsx'),
  route('theme', 'routes/theme.ts'),
  ...prefix('api', [
    route('health', 'routes/api.health.ts'),
    route('techs', 'routes/api.techs.ts'),
    route('matchups', 'routes/api.matchups.ts'),
    route('matchups/:id', 'routes/api.matchups.$id.ts'),
    route('matchups/:id/vote', 'routes/api.matchups.$id.vote.ts'),
  ]),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
