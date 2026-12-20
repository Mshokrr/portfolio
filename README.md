# Mohamed Shokr — Portfolio

A monorepo (npm workspaces) holding two Astro frontends for the portfolio, so a new design can be built without touching the live one.

| App | Folder | Astro | Dev URL |
| --- | --- | --- | --- |
| **classic**: the current site (Self Esteem template, Markdown content) | [`apps/classic`](apps/classic) | 6 | http://localhost:4321 |
| **starter**: the new design (Nohead portfolio starter) | [`apps/starter`](apps/starter) | 7 | http://localhost:4322 |

## Getting started

Requires Node 22.23.4 or newer. Install once, from the repository root:

```bash
npm install
npm run dev:classic    # http://localhost:4321
npm run dev:starter    # http://localhost:4322 (run both at once in two terminals)
npm run build          # builds both apps, each into its own dist/
```

Any app script also runs with `npm run <script> -w <app>`, e.g. `npm run preview -w classic`.

Each app keeps its own README, dependencies, Prettier config and deploy settings. The starter reads its content from Nohead and needs `NOHEAD_API_KEY` to show any; see [`apps/starter/README.md`](apps/starter/README.md).

## Deploying

Point each hosting project (Vercel, Netlify, Cloudflare) at this repository with its root directory set to the app's folder.
