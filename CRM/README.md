# CRM

The CRM companies get from BuzingBee on a subscription. React 19 + Vite +
Material UI. It is an app of its own: it shares no files with `../AdminPanel`, only the API
in `../Backend`.

One build serves two addresses, told apart by the host name (`src/services/api.js`):

| Address | For |
| --- | --- |
| `admin.crm.buzingbee.com` | A company's owner and admins |
| `team.crm.buzingbee.com` | The rest of a company's office |

Telecallers use the phone app (`../BuzingBeeApp`), not this. BuzingBee onboards companies and
keeps their plans and bills in its own panel: `super.buzingbee.com`, "CRM" in the menu
(`../AdminPanel/src/pages/companies/`). BuzingBee's own office cannot sign in here. To use the CRM
itself, BuzingBee is onboarded as a client ("This is our own company"), with a login of its own and
the normal bill, marked as paid in cash.

The look of both this app and `../AdminPanel` is written down in `../docs/design.md`: read it
before changing or adding a screen.

## Develop

```bash
npm install
npm run dev        # port 5174, with the API on http://localhost:3001
npm run lint
```

Then open `http://admin.crm.localhost:5174` or `http://team.crm.localhost:5174`: `http`, not
`https` (the dev server has no certificate, so `https` can't connect).

## Build and deploy

`Dockerfile` builds the app and serves it with nginx (`nginx.conf`) on port 80. Point both
addresses at that one container, and add them to `CORS_ORIGINS` in the API's settings if that
is set. On `*.buzingbee.com` the app calls `https://api.buzingbee.com/api`; set
`VITE_API_BASE_URL` at build time for any other.

In a hosting panel: build path `/CRM`, build type Dockerfile, port 80. By hand, on port 8081:

```bash
docker compose up -d --build
```

## Layout

- `src/components/Shell.jsx` - the menu and the frame of every page (its margins are here)
- `src/components/parts.jsx` - page title, panel, dialog and the other shared pieces
- `src/pages/crm/` - leads, telecallers, phones, mobile app
- `src/pages/settings/` - lead fields, stages, call outcomes, products, sources
