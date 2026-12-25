# Prism in a browser tab

A copy of Prism a visitor can try with nothing installed and no server behind it. It is the real app: the same pages and the same `/api` code, running inside the visitor's own browser with a made-up family.

    npm ci
    npm run build         # Prism itself, which this copies its pages from
    npm run demo:build    # writes browser-demo/out
    npm run demo:test     # opens it in Chromium and uses it

`browser-demo/out` is plain files. Any static host can serve it, from the root of an address.

## How it works

- `worker.ts` is a service worker, a script the browser runs in the background for a site. It answers every request the pages make.
- `/api` requests go to Prism's own route handlers. Their database is [PGlite](https://github.com/electric-sql/pglite), which is Postgres compiled to run in a browser, filled by the repository's own schema, migrations and `seed.ts`.
- `household.ts` adds a full day for the made-up family and signs in as Alex. Everyone's PIN is 1234.
- `shims/` stands in for what a browser has no version of: Redis, Next's request helpers and Node's crypto.
- Nothing under `src/` knows about the demo.

## Limits

- Changes stay in the visitor's browser and disappear when the browser puts the worker to sleep, soon after the last demo tab closes.
- Google, iCloud, Microsoft and the other connections do nothing here. Weather is made up.
- The first visit downloads about 12 MB.
- Maps ask tiles.openfreemap.org for their streets, as Prism itself does.
- It needs the root of an address, such as `demo.example.org/`, and does not work under a path such as `example.org/prism/`.
- It has only been tested in Chromium.
