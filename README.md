# juddgurtman.com

Personal site. [Astro](https://astro.build) and Tailwind CSS, built by a GitHub Action and hosted on GitHub Pages. Judd Bot, the assistant on the Ask page, is a separate Cloudflare Worker in [`bot/`](bot/).

## Pages

| Page | File |
|---|---|
| Home | `src/pages/index.astro` |
| Ask Judd Bot | `src/pages/ask.astro` and `src/scripts/ask.js` (the orb, the chat, voice) |
| Work | `src/pages/work/index.astro`; case studies in `src/pages/work/*.astro` |
| Experience, Writing, About | `src/pages/*.astro` |
| Resume | `src/pages/resume.astro`, which is also the source of `public/judd-gurtman-resume.pdf`: after an edit, run `npm run build && node scripts/resume-pdf.mjs && npm run build`, which prints the page to that file and stops if it runs past one page |

Projects and write-ups shown on more than one page live in `src/data/projects.ts`. Colors and type are in `src/styles/global.css` (light and dark follow the system on every page).

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # writes dist/
npm run preview    # serves dist/
```

The Ask page talks to `bot.juddgurtman.com`, or to a local Worker at `127.0.0.1:8787` when the page runs on localhost. To try it locally, run the Worker (see [`bot/README.md`](bot/README.md)) and serve the site on port 8765, the origin the local Worker allows: `npm run build && npx astro preview --port 8765`.

## Link previews

Each page's preview image (the card LinkedIn, Slack or iMessage shows for a shared link) is `public/og/<slug>.png`: `/` is `home.png`, `/work/coach/` is `work-coach.png`. `src/layouts/Base.astro` uses the page's card when it exists and the headshot when it doesn't. A card shows the page's `<Base title>` and the first sentence of its `description`, so after adding a page or changing either one, rerun:

```bash
node scripts/og.mjs
```

It renders with Playwright and the Chrome on this Mac (it finds Playwright in `node_modules` or the npx cache; if neither has it, run `npx playwright --version` once). Neither is a dependency of the site, so the build doesn't need them. LinkedIn caches a preview for about a week; its Post Inspector refreshes it.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: install, the bot's offline tests, build, publish to Pages. The repo's Pages source must be set to **GitHub Actions** (Settings → Pages). The custom domain comes from `public/CNAME`.

Judd Bot deploys separately: `cd bot && npx wrangler@4 deploy`. Its facts file is bundled into the Worker, so a change to `bot/facts.md` needs a redeploy.

## Deployment monitor

`monitor/` collects open deployment roles and AI news. Several times a day `.github/workflows/monitor.yml` runs `monitor/collect.mjs` (it asks hourly, and GitHub skips some scheduled runs; `status.json` says when the last one was), which reads the public job boards of the companies in `monitor/companies.json` (Ashby, Greenhouse and Lever) and the feeds in `monitor/feeds.json`, and commits what it found to the `monitor-data` branch:

| File | What's in it |
|---|---|
| `roles.json` | Every open role whose title is forward deployed, deployment, solutions or operations work, with where it is and whether it's open to a new graduate |
| `news.json` | The last 21 days of stories about AI agents, deployment, funding, evals and jobs |
| `history.json` | One row of counts per day |
| `status.json` | When it last ran, and which boards and feeds it could read |

The rules for which titles and stories count are in `monitor/lib.mjs`, with tests: `node --test monitor/lib.test.mjs`. To run it by hand: `node monitor/collect.mjs --out <folder>`. Pushes to `monitor-data` don't deploy the site.

## Rules

- Every AI result on the site comes from a measured run, and each case study says which run or replay.
- The internship is shown without company data: no internal rates or volumes, no client, coworker, system or vendor names beyond what's on the Experience page.
- Judd Bot answers only from `bot/facts.md` and the text of the site's pages (`bot/site.md`), and every fact links a public page that backs it.
