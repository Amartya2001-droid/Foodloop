# FoodLoop

**A food-rescue web app that connects surplus food from bakeries, grocers and kitchens with neighbours, food banks and community fridges, with AI search, recipes and a cited helper powered by Cohere.**

[![CI](https://github.com/Amartya2001-droid/Foodloop/actions/workflows/ci.yml/badge.svg)](https://github.com/Amartya2001-droid/Foodloop/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/Amartya2001-droid/Foodloop/actions/workflows/deploy.yml/badge.svg)](https://github.com/Amartya2001-droid/Foodloop/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

### [▶ Try the live demo](https://amartya2001-droid.github.io/Foodloop/)

No sign-up needed. The demo loads fictional listings around Halifax, Nova Scotia, and everything you do stays in your own browser.

![FoodLoop home page](docs/screenshots/home.webp)

## Try it in one minute

1. Open **Find food** and type what you need into **Describe what you need**, for example "vegan dinner for 20 people tonight". Cohere Rerank orders the listings by fit.
2. Open any listing and press **Suggest recipes** for three recipes that use it with other food nearby.
3. Press the chat button and ask the helper a question. Its answer highlights the facts it used and links the listings they came from.
4. Reserve a pickup, mark it collected on **Pickups**, and watch the **Impact** page count the food saved.

## What it does

| | |
| --- | --- |
| **Find and map food** | Search, filter by category and dietary needs, sort by pickup deadline, and switch between a list and an OpenStreetMap map of listings and partner fridges, food banks and shelters. |
| **Post food** | A validated three-step form with photo upload (resized in the browser), partner drop-off picker and "use my location". |
| **Food-safety check** | Every listing gets a rule-based verdict that explains itself: best-before dates, 4 °C fridge and -18 °C freezer targets, the 2-hour danger-zone rule and stale readings. |
| **Reserve and collect** | Book a time inside the donor's window, then mark it collected or cancel. Expired food drops out automatically. |
| **Fridge monitor** | 24-hour temperature charts for partner fridges, with warm-spell and offline detection. |
| **Impact dashboard** | Kilograms rescued, estimated meals and CO₂e, and a 7-day chart, counted only from food that was actually collected. |

<details>
<summary><strong>More screenshots</strong></summary>

| | |
| --- | --- |
| ![Find food with filters](docs/screenshots/find-food.webp) | ![Map of listings and partners](docs/screenshots/map.webp) |
| ![Listing with safety check and reservation form](docs/screenshots/listing-detail.webp) | ![Fridge monitor charts](docs/screenshots/monitor.webp) |
| ![Impact dashboard](docs/screenshots/impact.webp) | ![Dark mode](docs/screenshots/dark.webp) |

<p align="center"><img src="docs/screenshots/mobile-find-food.webp" alt="FoodLoop on a phone" width="260" /></p>

</details>

## AI features (Cohere)

| Feature | Model | How it works |
| --- | --- | --- |
| **Describe what you need** | Rerank 5 fast | Ranks available listings against a plain-language request and shows each match's relevance. |
| **Grounded helper** | Command A | Sends the conversation plus live listings and partners as documents. Cohere's citations are highlighted in the answer and linked to their listings. |
| **Recipe ideas** | Command A, JSON mode | Returns three structured recipes. The proxy rejects anything that isn't well-formed. |

Captured from the live site:

| Smart search | Cited helper |
| --- | --- |
| ![Plain-language search ranked by Cohere Rerank](docs/screenshots/live-search.webp) | ![Helper answer with highlighted citations and source links](docs/screenshots/live-helper.webp) |

![Three recipe ideas for day-old sourdough](docs/screenshots/live-recipes.webp)

Without an API key, every feature falls back to an offline version (keyword ranking, a rule-based helper), and the UI says which mode it's in.

## Engineering highlights

- **No secret in the browser.** The site is static, so it never calls Cohere directly. A small proxy on Cloudflare Workers holds the key, owns the prompts, validates and size-limits every request, rate-limits each client, and only lets the site's own origin call it from a browser.
- **One handler, three runtimes.** The same fetch-style handler runs as Vite dev middleware, as a Cloudflare Worker, and as a single-file bundle that can be pasted into the Cloudflare dashboard. A test fails if that bundle falls out of date.
- **Business rules kept out of the UI.** Safety checks, the pickup lifecycle, impact maths and validation are pure TypeScript in `src/domain/`, each with its own tests.
- **Tested end to end.** 129 Vitest unit and component tests, plus Playwright journeys in Chromium on desktop and a Pixel 7 viewport (including the AI features against a stubbed proxy). GitHub Actions runs typecheck, tests, build and Playwright on every pull request.
- **Built to be used.** Light and dark themes, responsive down to phone size, keyboard and screen-reader friendly forms, reduced-motion support, and lazy-loaded map and chart pages to keep the first load small.

## Architecture

```mermaid
flowchart LR
  U[Browser<br/>React SPA on GitHub Pages] -- "/status, /chat, /rerank, /recipes" --> W[Cloudflare Worker<br/>AI proxy]
  W -- "COHERE_API_KEY" --> C[Cohere API<br/>Command A + Rerank 5]
  U -- "listings, pickups, readings" --> L[(localStorage<br/>Repository)]
```

- **Frontend:** React 18 + TypeScript SPA with hash routing, so deep links work on any static host.
- **Data:** a small `Repository` interface (`load`, `save`, `reset`) backed by localStorage. Swapping in an HTTP API later wouldn't touch the pages.
- **AI proxy:** `server/handler.ts`, deployed as a Cloudflare Worker. The site finds it through the `AI_API_URL` repository variable at build time. The URL is public, and the key stays in the Worker.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Leaflet + OpenStreetMap · Recharts · Cohere (Command A, Rerank 5) · Cloudflare Workers · Vitest · Testing Library · Playwright · GitHub Actions · GitHub Pages

## Run it locally

You need Node.js 20 or newer.

```sh
git clone https://github.com/Amartya2001-droid/Foodloop.git
cd Foodloop
npm ci
npm run dev            # http://localhost:5173
```

The app works fully without AI. To turn the Cohere features on locally, copy `.env.example` to `.env.local` and set `COHERE_API_KEY`. `npm run dev` then serves the proxy at `/api/ai`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck and build static files into `dist/` |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Playwright on desktop and mobile (run `npx playwright install chromium` once first) |
| `npm run build:worker` | Rebuild `cloudflare/worker.js` after changing `server/` |

<details>
<summary><strong>Project structure</strong></summary>

```
src/
  domain/      Pure TypeScript rules: types, safety check, pickup lifecycle,
               impact maths, filters, validation, fridge summaries, helper answers.
  data/        Repository (localStorage), demo seed data and the React store.
  ai/          Browser client for the proxy, grounding documents, citation
               rendering and smart search with offline fallback.
  components/  Reusable UI: cards, filters, map, charts, forms, helper chat.
  pages/       One file per route.
server/        The Cohere proxy: one fetch-style handler plus Node and Workers adapters.
cloudflare/    Single-file Worker build for pasting into the Cloudflare dashboard.
e2e/           Playwright journeys, including the AI features against a stub.
```

</details>

<details>
<summary><strong>Food-safety rules</strong></summary>

`src/domain/safety.ts` returns a verdict (`good`, `caution`, `unsafe`) plus the reason for every check:

- Past best-before → unsafe. Within 24 hours → caution.
- Dairy, meat, fish or prepared food stored at room temperature → caution.
- Refrigerated food: last reading above **4 °C** → caution; more than **2 hours** above 4 °C in total → unsafe. Frozen food uses **-18 °C**.
- No reading yet, or the latest one older than 30 minutes → caution.

The check is guidance based on common food-safety guidelines, not a certification, and the app says so. Impact estimates use 0.544 kg of food per meal and 2.5 kg CO₂e per kg kept out of landfill, and are labelled as estimates.

</details>

<details>
<summary><strong>Deploying your own copy</strong></summary>

**Site (GitHub Pages):** in the repo, set **Settings → Pages → Source** to **GitHub Actions**, then run **Actions → Deploy to GitHub Pages**. The build reads `BASE_PATH`, so assets resolve under `/<repo>/`.

**AI proxy (Cloudflare Workers, free tier):** either run

```sh
npx wrangler login
npx wrangler secret put COHERE_API_KEY
npx wrangler deploy
```

or, with no terminal, create a Hello World Worker in the Cloudflare dashboard and paste in [`cloudflare/worker.js`](cloudflare/worker.js). Then:

1. Under the Worker's **Settings → Variables and Secrets**, add a **Secret** `COHERE_API_KEY` and a **Text** variable `ALLOWED_ORIGINS` with your site's origin (for example `https://<your-username>.github.io`).
2. Optionally set `COHERE_CHAT_MODEL` or `COHERE_RERANK_MODEL` to use other Cohere models.
3. Add a repository variable **AI_API_URL** (Settings → Secrets and variables → Actions → Variables) with the Worker's URL, and run the Pages deploy again.

If a Cohere call fails, the app shows the status code Cohere returned, for example "(Cohere 401)", which makes setup problems easy to spot.

</details>

## Background

FoodLoop began as a November 2025 hackathon project ("FoodLoop AI") built on Replit with Express, PostgreSQL and OpenAI. When that deployment went away, I rebuilt it from scratch as this self-contained app. It keeps the same idea and core features, replaces the old mocked AI scores with transparent rules and real Cohere features, and adds tests throughout. The original code is still in the git history.

All names, places and readings in the demo data are fictional.

## License

[MIT](LICENSE) · Built by [Amartya Karmakar](https://github.com/Amartya2001-droid)
