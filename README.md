# WanderLust

[Explore sample stays](https://wanderlust-delta-three.vercel.app)  ·  [![Verify](https://github.com/RaoAdi7ya/WanderLust/actions/workflows/node.js.yml/badge.svg)](https://github.com/RaoAdi7ya/WanderLust/actions)

**Explore stays by destination, plan a trip and manage reservations.** An Express application with server-rendered EJS pages, MongoDB and a responsive listing gallery.

[Local setup](#local-setup) · [Runtime modes](#runtime-modes) · [Checks](#checks)

## Runtime modes

| Mode | Available features |
| --- | --- |
| Sample browsing | Search the bundled catalog, filter by category and open listing details. No accounts or writes. |
| Connected | Passport sign-in, host listings, reviews, reservations, guest trips and cancellations. Cloudinary, MapTiler and Groq power optional integrations. |

Production without `ATLASDB_URL` displays an explicit sample banner. An empty connected database has no listings until a host creates one. No seed script runs during deployment.

## Local setup

Use Node.js 22 and a development MongoDB database. Create an untracked `.env` file.

| Variables | Purpose |
| --- | --- |
| `ATLASDB_URL`, `SECRET` | MongoDB connection and a long random session secret |
| `CLOUD_NAME`, `CLOUDINARY_KEY`, `CLOUD_SECRET` | Image uploads |
| `MAPTILER_KEY` | Browser map and geocoding. Restrict this key to your domains. |
| `GROQ_API_KEY` | Travel planning assistant |

```sh
npm ci
npm start
```

Open http://localhost:8080. For local development MongoDB defaults to the local `wanderlust` database. Keep sample data separate from real accounts.

## Checks

Run `npm test` to render the catalog, a detail page and a filtered view against sample data, and verify that writes are blocked. For the connected app, verify ownership checks with two test accounts, including cancellation and overlapping dates.
