# iherng Journal + AIherng

Peko's independent reading companion to Sean Tan's (@iherng) Malaysian property
channel, live at https://iherng-journal.pages.dev. Peko writes in Malaysian
Mandarin mixed with English; reply in the same mix, keep it short, and ask
before anything that pushes, deploys or deletes.

README.md and ask-sean/README.md are the detailed references. This file is the
short map plus what changed recently.

## Layout

- `app/`, `components/`, `lib/`: the Journal, a **static export** built with vinext
  (Next.js API on Vite), deployed to Cloudflare Pages from `dist/client`.
- `content/articles/*.json`: every article. Property reviews are published as pages;
  iherng Podcast and Buyer Guides are AIherng's knowledge base only.
- `lib/articles.ts`: imports and registers every article. Reviews are listed newest
  first under `// Property reviews, newest first`.
- `ask-sean/`: AIherng, a Cloudflare Worker (`ask-sean-api`) with D1 and DeepSeek.
  Its knowledge base is built from `content/articles`.
- `.research/`: captions and downloads, git-ignored.

## Commands (Windows: use `npm.cmd` if PowerShell blocks scripts)

```sh
npm ci                     # root, and again in ask-sean/
npx tsc --noEmit
node scripts/check-content.mjs
npm run build              # prebuild patches vinext, checks content, regenerates SEO assets
npx wrangler pages deploy dist/client --project-name iherng-journal --branch main --commit-dirty=true
cd ask-sean && npm run kb:build && npm run worker:deploy    # only when the knowledge base changed
```

A preview of a branch: `--branch <name>` gives `https://<name>.iherng-journal.pages.dev`.
Peko is already logged in to wrangler and GitHub on this PC.

## Gotchas

- **vinext .txt bug.** `scripts/patch-vinext.mjs` runs before every build and teaches
  vinext's `stripRscSuffix` about static-export `.txt` RSC files. Without it, going
  back to the page a visit started on shows `/page.txt` and raw RSC text. If it ever
  warns that the code changed upstream (after a vinext upgrade), recheck the bug:
  Property Reviews → Calculators → Property Reviews must stay on `/property-reviews`.
- No `force-dynamic`: the site is `output: 'export'`, every route must prerender.
- The 4 Steps answers live in the visitor's localStorage (`lib/four-steps-store.ts`).
  They leave the browser only when the visitor presses "Get AIherng's suggestions",
  as a private `/api/ask` call with a `situation` (never stored).
- Captions: `.claude/skills/iherng-article/scripts/fetch_episode.py` or yt-dlp at
  `%USERPROFILE%\dev\tools\yt-dlp.exe`, cleaned with `scripts/clean_youtube_vtt.py`.
  Dates are Malaysia time.
- There is no DeepSeek key on this PC, so `kb:enrich` and `eval:route` can't run:
  write `ask-sean/knowledge/enrich/<id>.json` by hand, then `npm run kb:build`.

## Content workflows

- **Articles and property reviews**: skill `.claude/skills/iherng-article`
  (reviews: `references/property-reviews.md`). Every claim must be something Sean
  said in that video; leave unclear points out.
- **After adding reviews**: add each one's price to `content/review-prices.json`,
  update the review count in `app/property-reviews/page.tsx` and `README.md`, then
  build. A price entry is the home price Sean states in the video, in RM:
  `"anisa-serenia-city": { "from": 730000, "to": 1000000 }`. Use the asking, listing
  or launch price for the units the review is about (not a loan amount, renovation
  cost, shop lots or another project); leave `to` out for a single figure. For
  RUMAWIP, PPAM or other schemes with eligibility rules add
  `"restricted": "RUMAWIP affordable housing: eligibility rules apply."`. No stated
  home price, or not a home (factories, shops): leave it out of the file.
- **AIherng knowledge** (Asking Sean episodes): write the Q&A article, register it,
  `cd ask-sean && npm run kb:sync`, hand-write `knowledge/enrich/<id>.json`
  (`{ id, sourceHash, reviewed: false, aliases, questions }`), `npm run kb:build`,
  then deploy the Worker and the site.

## 4 Steps (`/four-steps`)

- `/four-steps` is a leather diary cover (`components/four-steps-cover.tsx`); tapping
  it opens `/four-steps/1`. Pages: `1`, `2`, `3`, `4-pick`, `4-checks`, `4-worst`,
  `4-risk`, `4-decide`, `4-next` (`lib/four-steps-pages.ts`, route
  `app/four-steps/[page]`). Pages turn like a book (CSS in `app/globals.css`).
- Design Peko approved: plain off-white ruled paper, the site's own fonts, plain tabs,
  only the teacher's red tick and stamp. He rejected a fancier exercise-book look
  (handwriting, holes, sticky notes). Handwriting is only on the cover (Great Vibes).
- `4-next` ("What next") has AIherng's private suggestions, reviewed projects within
  the Step 2 range (`content/review-prices.json`, `lib/recommend.ts`) and a Sponsored
  box fed by `content/sponsored.json` (empty until Sean signs a developer). Sponsored
  listings are always labelled and are never mentioned by the AI.

## Mobile

Below 1,180px the header collapses into a menu, so a bottom tab bar
(`.mobile-tabbar` in `components/journal-nav.tsx`) shows AIherng, 4 Steps, Reviews
and Calculators. Anything sticky at the bottom must sit at `bottom: var(--tabbar-h)`.
