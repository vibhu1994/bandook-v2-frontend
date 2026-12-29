# Bandook v2 — frontend

The website for Bandook: connect Strava, pick quote packs, build your own
packs, and (for the admin) review packs and manage the official ones.

Backend: [bandook-v2-backend](https://github.com/vibhu1994/bandook-v2-backend).
How the frontend works, from scratch: [docs/05-frontend.md](docs/05-frontend.md).

## Run it while developing (GitHub Codespaces)

The frontend needs the backend running next to it.

```bash
# In your backend codespace, in a second terminal tab:
cd /workspaces
git clone https://github.com/vibhu1994/bandook-v2-frontend
cd bandook-v2-frontend
npm install
npm run dev          # site on port 5173; /api calls are forwarded to the backend on 5000
```

See docs/05-frontend.md, "Developing in Codespaces", for the two backend
settings and the Strava callback domain to change.

## Build for hosting

```bash
npm run build        # writes plain HTML/CSS/JS to dist/
```

Set `VITE_API_URL` to the backend's address when building for production
(Step 7 covers this on Render).

## Layout

```
src/
  main.jsx              entry point + list of pages (routes)
  api.js                every call to the backend
  auth.jsx              who is logged in (shared with all pages)
  index.css             colours, fonts, dark mode
  lib/                  formatting, CSV reading, pack switching
  components/           layout, buttons/switches, demo card, CSV uploader
  pages/                one file per page
public/                 favicon and other static files
```

## Before applying to Strava for more than 10 users

Strava's brand guidelines (developers.strava.com/guidelines) ask apps to use
their official "Connect with Strava" button and "Powered by Strava" logo.
Download those images into `public/` and swap them in for the text versions
in `components/Layout.jsx` and `pages/Landing.jsx`.
