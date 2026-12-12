> **THIS PROJECT IS 60% COMPLETE.**

<p align="center">
    <img src="assets/icon-gray.svg" width="128" height="128" alt="Icon of Enjoy Your Day, a square white outline with dot-circled eyes and a smiley face, slightly tilted to the right.">
</p>

<p align="center">
    <h1 align="center">Enjoy Your Day, Everyday.</h1>
</p>

_Enjoy Your Day_ is a simple offline web app for tracking daily goals. It is a proof-of-concept app for [Retend](https://github.com/resuite/retend), a lightweight web framework built on fine-grained reactive cells.

## 🚀 Deployment

The app runs on a Cloudflare Worker: [enjoy-your-day.adebolaakomolafe.workers.dev](https://enjoy-your-day.adebolaakomolafe.workers.dev/). The Worker serves the built app and the push notification API under `/__api`.

## ✨ Features

- 📝 Simple and intuitive interface.
- 📈 Personalized set for each day.
- 📊 Tracks your progress and provides recommendations.
- 📦 Easy to use and customizable.

## 🏁 Getting Started

### 🛠️ Prerequisites

The app is a progressive web application. Most of the functionality lies in the client that runs in the browser; a Cloudflare Worker serves it and the push notification API. It is built using the following technologies, among others:

- [pnpm](https://pnpm.io/)
- [Vite](https://vitejs.dev/)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) with [Hono](https://hono.dev/) and [D1](https://developers.cloudflare.com/d1/), deployed with [Wrangler](https://developers.cloudflare.com/workers/wrangler/)
- [TypeScript](https://www.typescriptlang.org/)
- [CSS Modules](https://github.com/css-modules/css-modules)
- [Retend](https://github.com/resuite/retend) (`retend`, `retend-web`, `retend-utils`, `retend-server` for static generation of the first screen, and `retend-web-devtools`), and
- [cells](https://github.com/adebola-io/cells).

### 🖥️ System Dependencies

Ensure you have the following dependencies installed on your system:

- [Node.js](https://nodejs.org/) 22 (see `client/.node-version`)
- [pnpm](https://pnpm.io/) 10 (pinned in `client/package.json`)

### 🎨 Design

The draft UI design is available on Figma [here](https://www.figma.com/design/ANBzTQord4FWzzxzsMzz61/Enjoy-Your-Day?node-id=16-52&t=NpdQhq0snsail8Y7-1).

### 📥 Getting Started

To get started, you need to clone the repository and install the dependencies.

```sh
git clone https://github.com/adebola-io/enjoy-your-day.git
```

## 🌐 Configuration

The Worker is configured in `client/wrangler.toml`: the app's static files
(unknown paths get the app), the D1 database `enjoy-your-day-db`, and a
cron trigger that sends each minute's scheduled notifications.

Secrets, set with `npx wrangler secret put <NAME>` in the client folder:

- `FIREBASE_SERVICE_ACCOUNT`: the Firebase service account JSON, used to
  send notifications through Firebase Cloud Messaging.
- `ADMIN_PASSWORD`: guards `/__api/users` and `/__api/notify`.

For local development, put them in `client/.dev.vars` (not committed).

`VITE_API_URL` can point the client at another API; by default it uses the
Worker's own `/__api`.

### 🚀 Running the Project

#### Client

In the client folder:

```sh
pnpm install
pnpm dev          # development server on http://localhost:5229 (with Retend DevTools)
pnpm build        # typecheck, then build; the welcome screen is pre-rendered (SSG)
pnpm preview      # serve the production build on the local Workers runtime
pnpm test         # unit tests (database, stored values, Worker API checks)
pnpm lint         # oxlint with the Retend rules
```

The Retend packages are installed from a pkg.pr.new preview build. Those
builds depend on a preview of `@adbl/cells` by URL, which is why
`client/pnpm-workspace.yaml` sets `blockExoticSubdeps: false`.

Only the welcome screen (`/`) is generated at build time; it is hydrated in
the browser. Every other page reads data kept on the device, so it is
rendered on the client. The Worker serves `index.html` for unknown paths.

#### Worker

In the client folder:

```sh
pnpm db:migrate        # apply D1 migrations locally
pnpm build && pnpm preview   # the app and API on the local Workers runtime
pnpm db:migrate-prod   # apply D1 migrations to Cloudflare
pnpm run deploy        # build, then `wrangler deploy`
```

The API (`client/worker/`) offers `POST /__api/register`,
`DELETE /__api/delete`, `POST /__api/notify` and `GET /__api/users`, as the
earlier Rust server did.

## 🤝 Contributing

Contributions are welcome! If you have any suggestions or improvements, please open an issue or submit a pull request.

## 📄 License

Enjoy Your Day is licensed under the [Functional Source License, Version 1.1, Apache 2.0 Future License](LICENSE.md).
