# 🛠️ SportLK Admin Website

<p align="center">
  <strong>A web control room for managing the SportLK sports community.</strong>
</p>

The SportLK admin website is the browser-based workspace for platform administrators. It supports member and community workflows alongside team, venue, match, and report administration.

## 🧰 Technology

| Layer | Technology |
| --- | --- |
| Web application | Next.js 16 · React · TypeScript |
| Live updates | Socket.IO client |
| API service | [NestJS backend](https://github.com/SportLK/backend) |
| Mobile client | [Expo / React Native](https://github.com/SportLK/mobile-frontend) |
| Database | MySQL, accessed by the backend |

The website communicates with the backend API. Database credentials and queries belong on the server side; do not expose MySQL credentials to browser code.

## ✨ Admin capabilities

- Review and manage members, teams, and venues
- Monitor matches and live scores
- Moderate community content and resolve reports
- Review team and organizer workflows
- View platform activity and statistics

## 🎨 Themes

The button beside the profile switches between light and dark, and the choice is kept in the browser. Colours are tokens in `app/globals.css`, used as Tailwind classes such as `bg-surface` and `text-ink`; `lib/theme-script.ts` applies the saved theme before the first paint.

## 🚀 Run locally

### Requirements

- Node.js 20.9 or later and npm
- The SportLK backend and an admin account (`npm run admin:create` in the backend). Every page needs a signed-in admin.

Install dependencies:

```bash
npm ci
```

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to the backend API URL, including `/api/v1`. Restart the server after changing it.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3002](http://localhost:3002).

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Build the production app |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check types |
| `npm test` | Run the unit and component tests |
| `npm run test:e2e` | Run the browser tests (see below) |

## 🧪 Tests

`npm test` needs nothing else running. The browser tests drive the real site and API. They create and delete data, so they only accept an API on this computer.

1. Start a backend on port 3105 against a disposable database (`npm run test:db:up` in the backend), with `CORS_ORIGIN=http://localhost:3201`, `AUTH_RATE_LIMIT=60`. Create a test admin there with `npm run admin:create`.
2. Build the site with `NEXT_PUBLIC_API_URL=http://localhost:3105/api/v1`, then run `npx next start --port 3201`.
3. Run `npm run test:e2e` with `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` set to that admin. Set `E2E_BROWSER_CHANNEL=msedge` or `chrome` to use an installed browser.

## ☁️ Deploy to Vercel

Deploy the backend first and check that `https://<backend>/api/v1/health/ready` answers.

| Setting | Value |
| --- | --- |
| Root directory | `./` (this repository) |
| Framework preset | Next.js |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | Default |

Add this environment variable for both Production and Preview:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://<backend>/api/v1` |
| `NEXT_PUBLIC_WS_URL` | Only if WebSockets use another host |

The build stops with an explanation if the address is missing, points at a local computer or is not HTTPS. The address is fixed at build time, so redeploy after changing it. Variables starting with `NEXT_PUBLIC_` are visible to everyone: never put a password, secret or database address in one.

Then add the site's address to `CORS_ORIGIN` on the backend. For preview deployments add a pattern such as `https://<project>-*.vercel.app`.

After deploying, check sign-in, a page refresh on `/users`, one change (for example a venue), live scores on `/matches`, sign-out, and the browser console for blocked requests.

## ☁️ Deploy to AWS Amplify

`amplify.yml` and `deploy-amplify.ps1` build a static export (`STATIC_EXPORT=true`) into `out`. `NEXT_PUBLIC_API_URL` has to be a public HTTPS address here too.

An export cannot send the security headers from `next.config.ts`. Add them under **Hosting → Custom headers** in the Amplify console; `lib/deployment-env.ts` lists them.

Set the backend's `PASSWORD_RESET_URL` to `https://<this site>/reset-password` wherever the site is hosted.

## 🔗 SportLK repositories

- [Backend API](https://github.com/SportLK/backend)
- [Mobile app](https://github.com/SportLK/mobile-frontend)
- [Admin website](https://github.com/SportLK/web-admin-frontend)
