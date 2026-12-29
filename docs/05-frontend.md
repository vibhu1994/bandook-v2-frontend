# Step 5 — The frontend

The backend (Steps 1–4) does the work. The frontend is what people see: a
website that calls the backend's API and shows the results.

## React in five ideas

If you know C++ or Python, React is mostly ordinary functions:

1. **A component is a function that returns what to show.** It uses JSX,
   which looks like HTML inside JavaScript:
   ```jsx
   function Greeting({ name }) {          // "props" = the function's arguments
     return <h1>Hi, {name}</h1>;          // {...} = insert a JavaScript value
   }
   ```
   Pages are components; so are buttons. Components use other components
   like tags: `<Greeting name="Vibhu" />`.

2. **State is a variable that redraws the screen when it changes.**
   ```jsx
   const [count, setCount] = useState(0);
   <button onClick={() => setCount(count + 1)}>{count}</button>
   ```
   You never update the screen by hand. You change the state, and React works
   out what to redraw. Think of the UI as a pure function `ui = f(state)`.

3. **Effects run code after drawing**, typically to load data:
   ```jsx
   useEffect(() => { api('/api/packs').then(setPacks); }, []);
   ```
   The `[]` at the end lists what the effect depends on. Empty means "run
   once when the page opens".

4. **Context shares a value with every component below it.** `auth.jsx`
   puts "who is logged in" in context, so any page can call `useAuth()`
   instead of passing the user down through every level.

5. **Routing maps addresses to pages.** `main.jsx` lists them:
   `/packs` → `<Store />`, `/packs/:slug` → `<PackDetail />`. Inside,
   `useParams()` reads `:slug`.

## How a page gets its data

Every page follows the same pattern. Here is `Store.jsx` in short:

```jsx
const [packs, setPacks] = useState(null);           // null = still loading
useEffect(() => { api('/api/packs').then(setPacks); }, []);
if (packs === null) return <Loading />;
return <ul>{packs.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
```

`api()` in `api.js` is the only place that talks to the backend:
- It adds `Authorization: Bearer <token>` when you're logged in.
- It turns backend errors into exceptions carrying the backend's message, so
  pages can show the message directly ("Add at least 25 quotes…").
- If the backend says the session has expired, it forgets the token and the
  app switches to the logged-out view.
- If the backend doesn't answer at all, it explains that the server may be
  waking up. That matters on Render's free plan.

`key={p.id}` on list items lets React match items between redraws. Always
give list items a stable id.

## Login, from the frontend's side

1. "Connect with Strava" is a plain link to `/auth/strava/login` on the
   backend. Everything with Strava happens there (backend Step 2).
2. The backend finally sends the browser to `/auth/callback#token=...`.
3. `AuthCallback.jsx` stores the token in `localStorage` (a small per-site
   store in the browser that survives page reloads), wipes it from the
   address bar, and opens the Activities page.
4. Logging out deletes the token from `localStorage`.

`RequireAuth` in `auth.jsx` wraps pages that need login (and, with
`admin`, admin-only pages), sending everyone else to the home page.

## The pages

| Address | File | What it does |
|---|---|---|
| `/` | `Landing.jsx` | What Bandook is, the live demo card, how it works |
| `/auth/callback` | `AuthCallback.jsx` | Finishes login |
| `/dashboard` | `Dashboard.jsx` | Recent activities with Rename, "Rename all default titles", history |
| `/settings` | `Settings.jsx` | Auto-rename switch, title length, description text, preview, disconnect |
| `/packs` | `Store.jsx` | All packs, switch them on/off, creator credit |
| `/packs/:slug` | `PackDetail.jsx` | One pack with sample quotes |
| `/my-packs` | `MyPacks.jsx` | Your packs with review status; start a new one |
| `/my-packs/:id` | `PackEditor.jsx` (author) | Edit, add quotes, CSV upload, submit |
| `/admin` | `Admin.jsx` | Stats, review queue, official packs |
| `/admin/review/:id` | `AdminReview.jsx` | Read a pack; approve, ask for changes, unpublish |
| `/admin/official/:id` | `PackEditor.jsx` (admin) | Edit an official pack, CSV upload |
| `/about` | `About.jsx` | Your bio, Strava link, UPI donation with QR code, data note |

`PackEditor` serves both authors and the admin. A `mode` prop picks the
backend endpoints and editing rules, so the editor and the CSV uploader
exist only once.

## The CSV uploader, `components/CsvUploader.jsx`

1. **Choose file.** Papa Parse reads it in the browser. It's a CSV library
   that handles commas and quote marks inside quotes, which a naive
   `split(',')` gets wrong. Headers are normalised, so `Text`, `TEXT ` and
   Excel's invisible byte order mark all work.
2. **Preview.** It shows how many quotes were found, which rows have no
   text (skipped), and the first five rows.
3. **Upload.** It sends 500 quotes per request, the backend's limit, with a
   progress count. A backend error like "Quote 7: Year must be…" is
   translated into the spreadsheet row the user can find: "Row 512: …".
4. **Template.** "Download template" builds a CSV with example rows suited
   to the pack ("Book" packs get a Harry Potter example).

## Design

The brief was minimal, clean and elegant, Strava orange, following the
user's dark mode.

- **Colours live in `index.css` as CSS variables**, with a second set inside
  `@media (prefers-color-scheme: dark)`. Components use names like
  `bg-paper`, `text-muted`, `border-line`, so dark mode needs no extra
  classes anywhere.
- **Three oranges, on purpose:**
  - `accent` `#FC4C02`, Strava's orange, for highlights: the default-title
    dots, strike-throughs, focus rings.
  - `accent-fill` `#D93F00` behind white button text. Pure Strava orange
    with white text is hard to read, especially in dark mode.
  - `accent-strong` for orange *text*: darker on white, brighter on dark.
- **Type:** Bricolage Grotesque, a slightly film-poster face, for headings
  and activity titles (the star of the product). The system font for
  everything else.
- **The one memorable element** is the landing page's activity card:
  "Morning Run" struck through, a real quote from your database in its
  place, and "Show another". Everything else is deliberately quiet: lists
  with hairline dividers, like an activity feed, rather than boxes everywhere.
- **Small touches:** a renamed title glows orange briefly, to show what
  changed. Motion is switched off for users whose device asks for reduced
  motion. Every control has a visible keyboard focus ring. Layouts were
  checked at phone width (390 px) and desktop, in light and dark.

`components/ui.jsx` holds the shared pieces (`Button`, `Toggle`, `Notice`,
`Field`, `Section`…). Change a style there and it changes everywhere.

## Developing in Codespaces

While developing, the frontend's dev server (port 5173) forwards `/api` and
`/auth/strava` requests to the backend (port 5000). To the browser it's all
one site, so there's one address to configure:

1. In the **backend** `.env`, add (with your codespace's 5173 address):
   ```
   BACKEND_URL=https://<your-codespace>-5173.app.github.dev
   FRONTEND_URL=https://<your-codespace>-5173.app.github.dev
   ```
   Both point at **5173**, because the browser reaches the backend
   *through* the frontend's forwarding.
2. On strava.com/settings/api, set the callback domain to
   `<your-codespace>-5173.app.github.dev`.
3. Run the backend (`npm run dev` in the backend folder) and the frontend
   (`npm run dev` in the frontend folder) in two terminal tabs.

In production (Step 7) the frontend and backend get separate addresses, and
`VITE_API_URL` tells the frontend where the backend is.

## How it was tested

- `npm run build` with no errors.
- Screenshots of every page with sample data, against a fake Strava server,
  in light and dark mode and at phone width. Two issues were found and
  fixed: the header button wrapping on phones, and low-contrast orange buttons
  in dark mode.
- In a real (headless) browser: a CSV upload to the Dota 2 pack (blank row
  skipped, a quote with commas and quote marks arrived intact, capitalised
  headers understood), and Rename on the Activities page updating the title
  in place.
