# FoodLoop

**Rescue surplus food, feed your neighbours.**

FoodLoop connects surplus food from bakeries, grocers and kitchens with neighbours, food banks and community fridges that can use it today. Donors post what they have and when it can be picked up; recipients find it on a list or map, reserve a pickup time and mark it collected; and an impact dashboard counts what was saved. A transparent food-safety check and a fridge monitor help people trust what they're picking up.

It runs entirely in the browser with no server, account or API key, so anyone can clone it and have it working in a minute. Add a Cohere API key and it gains [AI features](#ai-features-with-cohere): a helper that answers from the live listings with citations, plain-language search ranked by Cohere Rerank, and recipe ideas for rescued food.

![FoodLoop home page](docs/screenshots/home.webp)

> **Live demo:** [amartya2001-droid.github.io/Foodloop](https://amartya2001-droid.github.io/Foodloop/), hosted free on GitHub Pages (see [Deploy](#deploy-to-github-pages)). The AI features switch on there once the Cohere proxy is deployed.

## Features

| | |
| --- | --- |
| **Find food** | Browse what's ready now, search by food, donor or place, filter by category and dietary needs (vegan, halal, gluten-free…), and sort by pickup deadline, newest or shelf life left. |
| **Map view** | Listings and partner food banks, fridges and shelters on an OpenStreetMap map (Leaflet, no key needed). |
| **Post food** | A three-part form (what, who and where, when) with inline validation, an optional photo resized in the browser, a drop-off partner picker that fills in the address, and "use my location". |
| **Safety check** | Every listing gets a rule-based verdict that explains itself: best-before date, perishables left out, the 4 °C fridge and -18 °C freezer targets, the 2-hour danger-zone rule and stale readings. Donors can log thermometer readings and the verdict updates straight away. |
| **Reservations and pickups** | Reserve a time inside the donor's window, then mark the pickup collected or cancel it. Expired food drops out of the browse view automatically. |
| **Fridge monitor** | 24-hour temperature charts for partner fridges, with warm-spell tracking and offline detection. |
| **Impact** | Kilograms rescued, estimated meals and CO₂e, pickups completed, a 7-day chart and a category breakdown, counted only from food that was actually collected. |
| **Organizations** | Directory of food banks, community fridges and shelters with hours, what they accept, fridge status and linked donations. |
| **Helper chat** | Answers questions about using FoodLoop and food safety. With Cohere on, answers are grounded in the live listings and cite them; offline, a rule-based helper answers from the app's own data. |
| **Describe what you need** | Type a request like "vegan dinner for 20 tonight" and get the best matches, ranked by Cohere Rerank (or by keywords offline). |
| **Recipe ideas** | With Cohere on, each listing can suggest three simple recipes using that food and what else is nearby. |
| **Polish** | Light and dark themes, responsive down to phone size, keyboard and screen-reader friendly forms, reduced-motion support. |

<table>
  <tr>
    <td><img src="docs/screenshots/find-food.webp" alt="Find food with filters" /></td>
    <td><img src="docs/screenshots/map.webp" alt="Map of listings and partners" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/listing-detail.webp" alt="Listing with safety check and reservation form" /></td>
    <td><img src="docs/screenshots/monitor.webp" alt="Fridge monitor charts" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/impact.webp" alt="Impact dashboard" /></td>
    <td><img src="docs/screenshots/helper.webp" alt="Helper chat" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dark.webp" alt="Dark mode" /></td>
    <td align="center"><img src="docs/screenshots/mobile-find-food.webp" alt="FoodLoop on a phone" width="240" /></td>
  </tr>
</table>

Screenshots are captured by the Playwright test suite.

## AI features with Cohere

FoodLoop works fully without AI. With a [Cohere](https://cohere.com) API key it adds three features, all built on Cohere's own strengths:

| Feature | Cohere model | What it does |
| --- | --- | --- |
| Grounded helper | Command A Plus (`command-a-plus-05-2026`) | Sends the conversation plus the live listings and partners as **documents**. Cohere's answer comes back with **citations**: cited phrases are highlighted and the listings used appear as links. |
| Describe what you need | Rerank 5 fast (`rerank-v5.0-fast`) | Re-orders available listings by how well they fit a plain-language request and shows each match's relevance. |
| Recipe ideas | Command A Plus, JSON mode | Returns three structured recipes. The proxy only accepts well-formed JSON. |

<table>
  <tr>
    <td><img src="docs/screenshots/ai-helper.webp" alt="Helper answer with a cited listing" /></td>
    <td><img src="docs/screenshots/ai-search.webp" alt="Plain-language search ranked by Rerank" /></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/ai-recipes.webp" alt="Recipe ideas on a listing" /></td>
  </tr>
</table>

_These screenshots come from the Playwright suite, which stubs the AI proxy, so the answer text shown is test data rather than live model output._

### How the key stays safe

A static site can't keep a secret, so the browser never talks to Cohere. It talks to a small proxy in [`server/`](server) that holds the key:

```
browser ──▶ FoodLoop proxy (/status, /chat, /rerank, /recipes) ──▶ Cohere API
            holds COHERE_API_KEY, owns the prompts, validates input,
            rate limits, allows only listed origins
```

- The proxy owns the system prompts, so a visitor can't repurpose it as a general chatbot. Requests are size-limited, each client is rate limited, and upstream errors are never passed back.
- If the proxy is missing, has no key or fails, every feature falls back to its offline version and the UI says which mode it's in.
- The production bundle contains no key and no Cohere URL.

### Try it locally

```sh
cp .env.example .env.local
# put your key in .env.local: COHERE_API_KEY=...
npm run dev
```

`npm run dev` mounts the proxy at `/api/ai` inside the Vite dev server, reading the key from `.env.local` (git ignores it). The helper header and the search panel will say "Cohere" when it's on.

### Deploy the proxy (optional, free tier)

The same handler runs as a Cloudflare Worker:

```sh
npx wrangler login
npx wrangler secret put COHERE_API_KEY
npx wrangler deploy
```

**No terminal?** The Worker is also built as one plain file, [`cloudflare/worker.js`](cloudflare/worker.js), that you can paste into the Cloudflare dashboard:

1. In Cloudflare, open **Workers & Pages → Create → Start with Hello World**, name it `foodloop-ai` and deploy.
2. Open **Edit code**, replace everything with the contents of `cloudflare/worker.js`, and deploy.
3. Under the Worker's **Settings → Variables and Secrets**, add a **Secret** `COHERE_API_KEY` with your key, and a **Text** variable `ALLOWED_ORIGINS` set to `https://amartya2001-droid.github.io`.
4. Copy the Worker's `workers.dev` URL and use it for **AI_API_URL** below.

After changing anything in `server/`, run `npm run build:worker` to refresh that file (a test fails if it's out of date).

`wrangler.toml` only allows requests from `https://amartya2001-droid.github.io`; change `ALLOWED_ORIGINS` if you host the site elsewhere. Then add a repository variable **AI_API_URL** (Settings → Secrets and variables → Actions → Variables) with the Worker's URL and rerun the Pages deploy. The URL is public by design; the key stays in the Worker.

## Getting started

You need Node.js 20 or newer (CI uses 22).

```sh
git clone https://github.com/Amartya2001-droid/Foodloop.git
cd Foodloop
npm ci
npm run dev
```

Open http://localhost:5173. The first visit loads fictional demo data for Halifax, Nova Scotia. Everything you do is saved in your browser's localStorage; **Reset demo data** in the footer puts the demo back.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Typecheck and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript in strict mode |
| `npm test` | Unit and component tests (Vitest + Testing Library) |
| `npm run test:e2e` | End-to-end tests in a real browser (Playwright, desktop and mobile). Run `npx playwright install chromium` once first. |

## How it works

```
src/
  domain/      Pure TypeScript rules, no React: types, safety check, pickup
               lifecycle, impact maths, filters, form validation, fridge
               summaries and the helper's answers. Each has its own tests.
  data/        Repository (localStorage), demo seed data and the React store.
  ai/          Browser client for the AI proxy, grounding documents,
               citation rendering and smart search with offline fallback.
  components/  Reusable UI: cards, filters, map, charts, forms, helper chat.
  pages/       One file per route.
server/        The Cohere proxy: one fetch-style handler, plus adapters for the
               Vite dev server (Node) and Cloudflare Workers.
e2e/           Playwright journeys, including the AI features against a stub.
```

- **Storage.** `src/data/repository.ts` defines a tiny `Repository` interface (`load`, `save`, `reset`) and a localStorage implementation. The rest of the app only talks to the store, so swapping in an HTTP API or a database later doesn't touch the pages.
- **Routing.** Hash-based routes (`/#/food/…`) so deep links work on any static host.
- **Bundle size.** The map and the chart pages are lazy-loaded, so the first download stays small.

### Safety rules

`src/domain/safety.ts` returns a verdict (`good`, `caution`, `unsafe`) plus the reason for every check:

- Past best-before → unsafe. Within 24 hours → caution.
- Dairy, meat, fish or prepared food stored at room temperature → caution.
- Refrigerated food: last reading above **4 °C** → caution; more than **2 hours** above 4 °C in total → unsafe. Frozen food uses **-18 °C**.
- No reading yet, or the latest one older than 30 minutes → caution.

The check is guidance based on common food-safety guidelines, not a certification, and the app says so.

### Impact estimates

Only collected pickups count. Meals use the common 1.2 lb (0.544 kg) per meal convention, and CO₂e uses a rough 2.5 kg per kg of food kept out of landfill. Both are labelled as estimates in the app.

### Sensor readings

Listings and partner fridges store readings in this shape, so a real sensor (for example a Wi-Fi thermometer posting to a small API) could feed the same charts:

```ts
interface SensorReading {
  id: string;
  temperatureC: number; // -40 to 60
  humidity: number;     // relative humidity, 0 to 100
  recordedAt: string;   // ISO 8601 timestamp
}
```

## Testing and CI

- **125 unit and component tests** cover the domain rules (safety edge cases, lifecycle transitions, impact maths, validation), every page's main behaviour, and the AI proxy (validation, prompts, citations, CORS, rate limiting, error hiding) against a mocked Cohere API.
- **Playwright** walks the whole loop in Chromium on desktop and a Pixel 7 viewport: browse, filter, open the map, post food, log a temperature, reserve, collect, check the impact total, the fridge monitor, the helper and dark mode, plus the Cohere features against a stubbed proxy.
- **GitHub Actions** runs typecheck, unit tests, a production build and the Playwright suite on every pull request and push to `main`.

## Deploy to GitHub Pages

1. In the repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions → Deploy to GitHub Pages → Run workflow**.

The site is then served at `https://<your-username>.github.io/Foodloop/`. The build reads `BASE_PATH` so assets resolve under the repo's path. Any other static host works too: run `npm run build` and upload `dist/`.

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Leaflet + OpenStreetMap · Recharts · Cohere (Command A, Rerank) · Cloudflare Workers · lucide-react · Vitest · Testing Library · Playwright · GitHub Actions

## Background

FoodLoop started as a November 2025 hackathon project ("FoodLoop AI") built on Replit with Express, PostgreSQL and OpenAI. When the Replit deployment went away, it was rebuilt from scratch as this self-contained app: the same idea and core features, with mocked AI scores replaced by transparent rules, and tests throughout. The original code is still in the git history before the rebuild.

All names, places and readings in the demo data are fictional.

## License

[MIT](LICENSE)
