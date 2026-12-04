# RSVP Event Management — Frontend

React app ng RSVP Event Management: gumawa ng event, i-share ang link, at makita kung sino ang pupunta.

Gamit: [React 19](https://react.dev), [Vite](https://vite.dev), [React Router](https://reactrouter.com) at [Tailwind CSS v4](https://tailwindcss.com).

Ang backend API ay nasa hiwalay na project: `RSVP-Event-Management-Backend`.

## Patakbuhin (local)

1. Patakbuhin muna ang backend (http://localhost:4000).
2. Dito sa folder na ito, isang beses lang:
   ```powershell
   npm install
   ```
3. Patakbuhin ang dev server (auto-reload habang nag-e-edit):
   ```powershell
   npm run dev
   ```
4. Buksan ang http://localhost:3000

Port 3000 ang gamit dahil iyon ang pinapayagan ng backend bilang default (`FRONTEND_ORIGIN`).

## Mga script

| Command | Gamit |
| --- | --- |
| `npm run dev` | Dev server sa http://localhost:3000 (`npm start` din) |
| `npm run build` | Production build sa `dist/` |
| `npm run preview` | Tingnan ang production build nang local |

## Istruktura

```
src/
  main.jsx            Entry point (router + styles)
  App.jsx             Mga route
  index.css           Tailwind: theme colors (light/dark), base styles, reusable classes
  lib/api.js          API calls, date helpers, localStorage
  components/
    Layout.jsx        Header + page wrapper
    EventForm.jsx     Form sa paggawa/pag-edit ng event
    ui.jsx            Alert, CopyField, useTitle
  pages/
    Home.jsx          /                 Mga event mo + gumawa ng event
    EventPage.jsx     /event/:id        Guest RSVP page
    ManagePage.jsx    /manage/:id#key=… Organizer dashboard (ang key ang susi; i-bookmark ito)
```

Mga reusable na class sa `src/index.css`: `card`, `btn`, `btn-primary`, `btn-sm`, `btn-danger`, `alert-*`, `pill-*`. Ang iba ay Tailwind utility classes mismo sa JSX.

## Configuration

Ang address ng backend ay galing sa `VITE_API_URL` (tingnan ang `.env.example`):
- Kapag wala, `http://localhost:4000` ang gamit (local development).
- Sa production, i-set ang `VITE_API_URL` sa hosting (o sa `.env` bago mag-build) sa tunay na URL ng backend, walang `/` sa dulo.

## Deploy

I-deploy sa static host (Vercel, Netlify, Cloudflare Pages):
- **Build command:** `npm run build`
- **Output folder:** `dist`
- **Environment variable:** `VITE_API_URL=https://url-ng-backend-mo`

Kasama na ang routing config para gumana ang mga link tulad ng `/event/abc` kahit i-refresh:
- `vercel.json` para sa Vercel
- `public/_redirects` para sa Netlify at Cloudflare Pages

Tandaan: idagdag ang address ng frontend sa `FRONTEND_ORIGIN` ng backend.
