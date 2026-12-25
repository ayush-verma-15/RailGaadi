# RailGaadi / RailPulse AI

Check where a train is heading, compare routes and see the estimated risk of a delay.

[Browse the tests](lib/railgaadi.test.ts) · [See how feedback is stored](https://github.com/ayush-verma-15/RailGaadi/commit/ad32baf94391badd8a0cc9d8f6cf42344624a154)

**Current status** — The hosted app stops at the passenger login screen. To explore the implementation, start with the tests above. Train lookups can fall back to sample data, and delay estimates use rules.

**A design decision** — A booking reference alone cannot prove who owns a ticket. [Passenger login stays disabled](https://github.com/ayush-verma-15/RailGaadi/commit/b968c47fc3022a48580e801ec55ae190f0df8eeb) until ownership can be verified.

---

## 🚀 Project Overview

RailGaadi is a full-stack Next.js application built with the App Router. The project is organized into reusable UI components, domain services, data adapters, state stores, and API routes.

Key capabilities:
- Live train telemetry and vehicle tracking
- Rule-based delay risk estimates
- Eco footprint analytics and carbon comparison
- Fleet matrix and mission-critical train dashboards
- Inter-corridor route planner
- Search-driven command console and train lookup
- Bookmark/watchlist persistence

---

## 📂 Repository Structure

```
RailGaadi-main/
├── app/                    # Next.js app router pages and API routes
│   ├── api/                # REST API endpoints for telemetry, search, analytics, etc.
│   ├── analytics/          # Analytics overview page
│   ├── bookmarks/          # Watchlist/bookmark page
│   ├── fleet/              # Fleet matrix page
│   ├── planner/            # Route planner page
│   ├── telemetry/[id]/     # Live telemetry detail page for each train
│   ├── train/[id]/         # Train detail pages
│   ├── layout.tsx          # Global layout wrapper
│   └── page.tsx            # Home / command console entry page
├── components/             # Reusable React components
│   ├── ai/                 # AI assistant and recommendations UI
│   ├── analytics/          # Analytics cards and widgets
│   ├── common/             # Generic UI elements (Badge, Card, VoiceSearch)
│   ├── journey/            # Journey-related display components
│   ├── layout/             # Navigation, footer, and page layout
│   ├── radar/              # Map and radar canvas components
│   ├── search/             # Search bar and result components
│   └── telemetry/          # Telemetry dashboard cards and timeline views
├── core/                   # Domain and service layer
│   ├── infrastructure/     # Adapters and data source integrations
│   └── services/           # Prediction and analytics engines
├── hooks/                  # Custom React hooks for telemetry and search
├── lib/                    # Helper modules for external APIs and caches
├── prisma/                 # Prisma schema and database config
├── store/                  # Zustand stores and global state logic
├── public/                 # Static assets
├── styles/                 # Global CSS and Tailwind styles
├── types/                  # Shared TypeScript types
├── utils/                  # Utility helpers
├── package.json            # Project dependencies and scripts
├── tsconfig.json           # TypeScript config
└── tailwind.config.ts      # Tailwind config
```

---

## ✨ Features

### Core User Features
- **Live telemetry dashboard**: Real-time train tracking and vehicle status display.
- **Search & command console**: Search train numbers or route names with keyboard shortcut `Ctrl+K` / `⌘K`.
- **Fleet matrix**: Overview of important trains and corridor status.
- **Planner**: Simulate route connections and compare estimated durations and eco impact.
- **Bookmarks**: Save favorite trains or telemetry items to a watchlist.
- **Analytics**: Delay risk scores, eco metrics, emissions comparison, and efficiency ratings.

### UX / UI
- responsive layout for desktop and mobile
- modern glassmorphism with dark theme
- animated menu/console interactions using Framer Motion
- map-based route visualization using MapLibre GL

### Data Services
- `TelemetryService` handles live telemetry fetch and updates
- `DelayPredictorEngine` computes delay risk from speed, station density, corridor constraints, and schedule lag
- `EcoAnalyticsEngine` computes energy, emission and carbon savings estimates
- External data integration through APIs such as OpenWeather, OpenTopography, and RailRadar integrations

---

## 🛠 Tech Stack

- **Next.js 14** (App Router)
- **React 18**
- **TypeScript 5.5**
- **Tailwind CSS**
- **Zustand** for global state
- **React Query** for async data fetching
- **MapLibre GL** for maps
- **Prisma** for database/client generation
- **Framer Motion** for motion and animation

---

## ⚙️ Requirements

- Node.js 18+ (recommended)
- npm 11+
- A modern browser for local development

---

## 🔧 Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd RailGaadi-main/RailGaadi-main
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy environment variables:
   ```bash
   cp .env.example .env
   ```

4. Add required keys to `.env`.

---

## 🌍 Environment Variables

The project uses the following environment variables. Populate them in a `.env` file at the project root.

```env
JWT_SECRET=
JWT_EXPIRES_IN=7d
BOOKING_OWNERSHIP_PROVIDER=
BOOKING_OWNERSHIP_API_URL=
BOOKING_OWNERSHIP_API_KEY=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_VERIFY_SERVICE_SID=
DATABASE_URL=
RAILRADAR_API_KEY=
NEXT_PUBLIC_MAPTILER_API_KEY=
OPENWEATHER_API_KEY=
OPENTOPOGRAPHY_API_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

- `JWT_SECRET`: required production secret with at least 32 characters.
- `BOOKING_OWNERSHIP_PROVIDER`, `BOOKING_OWNERSHIP_API_URL`, and `BOOKING_OWNERSHIP_API_KEY`: reserved for an authorized booking-ownership provider. No supported provider adapter is available yet; setting these values alone will not enable login.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID`: Twilio Verify credentials. Twilio can verify control of a phone number but cannot establish ticket ownership by itself.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`: required for persistent OTP challenge expiry, rate limiting, and replay protection before OTP login can be enabled.
- `PNR_VERIFY_MOCK`: local-development test mode only. Production login is disabled regardless of this setting.
- `DATABASE_URL`: MongoDB Atlas connection string for persistent complaints and reviews.
- `RAILRADAR_API_KEY`: API key for railway telemetry / schedule data.
- `NEXT_PUBLIC_MAPTILER_API_KEY`: Public MapTiler API key for basemaps.
- `OPENWEATHER_API_KEY`: OpenWeather API key for weather-driven analytics.
- `OPENTOPOGRAPHY_API_KEY`: OpenTopography key for terrain elevation or slope metrics.

### Passenger login integration contract

The server-side booking-ownership adapter must map the authorized provider response to the internal `BookingOwnershipVerifier` contract in `lib/booking-ownership.ts`. A successful proof must include an exact PNR, passenger name, train number, journey date, and booking-linked mobile number in E.164 format. The adapter must fail closed if any field is absent or mismatched.

The production flow must send Twilio Verify only to that provider-returned mobile number, persist a short-lived challenge, rate-limit requests and attempts, consume each challenge once, and issue a JWT only after Twilio returns an approved result. No provider-specific endpoint or response mapping is enabled until an authorized API contract is supplied and implemented. Production login therefore remains disabled.

---

## 🚀 Running Locally

Start the development server:

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

---

## 📦 Production Build

Build the app for production:

```bash
npm run build
```

Run the production server:

```bash
npm run start
```

---

## 🧪 Useful Scripts

- `npm run dev` — Start Next.js development server.
- `npm run build` — Build production assets.
- `npm run start` — Start Next.js production server.
- `npm run lint` — Run ESLint checks.
- `npm run prisma:generate` — Generate Prisma client from schema.
- `npm test` — Run validation unit tests.
- `npm run test:watch` — Run Vitest in watch mode.

---

## 🚦 Health and Release Endpoints

- `GET /api/health` — database and integration status
- `GET /api/release` — environment and deployed commit metadata

Use `/api/health` for uptime monitoring. It returns `503` when a configured database cannot be reached and `200` otherwise.

---

## ☁️ Vercel Deployment

1. Import `https://github.com/ayush-verma-15/RailGaadi.git` in Vercel.
2. Confirm Next.js is detected automatically.
3. Add environment variables from `.env.example` in Vercel Project Settings.
4. Set `JWT_SECRET` and `DATABASE_URL` for production. Passenger login remains disabled until an authorized booking-ownership API contract is available and implemented, Twilio Verify is wired to the provider-verified mobile number, and persistent OTP expiry/rate-limit/replay protection is configured. Do not use a PNR-status-only API for login.
5. Deploy the `main` branch.

After deployment:
- Open `/api/health`
- Open `/api/release`
- Verify `/login`, `/complaints`, `/community`, and `/admin`
- In Vercel Logs, confirm there are no build or server runtime errors

For rollback, reopen the Vercel deployment history and promote the previous successful deployment.

---

## 📌 Key Pages

- `/` — Home command console and search entry.
- `/fleet` — Fleet matrix and train dispatch overview.
- `/planner` — Route planner and corridor simulation.
- `/bookmarks` — Saved watchlist and favorites.
- `/telemetry/[id]` — Live train telemetry and diagnostics page.
- `/analytics` — Analytics summary panel.
- `/train/[id]` — Train-specific detail pages.

---

## 💡 Development Notes

- The app uses the App Router; page files in `app/` map directly to route URLs.
- Shared UI components are in `components/`, with specialized radar, telemetry, analytics, and layout components.
- Domain logic is inside `core/services/` and `core/infrastructure/`.
- Global client state is stored in `store/` using Zustand.
- Helpers and API integration utilities are stored in `lib/`.

---

## 🪄 Suggested Improvements

If you want to extend this project, consider:
- Adding authentication / user accounts
- Adding real-time websocket telemetry updates
- Improving route planner pathfinding with actual rail network graph data
- Adding unit / integration tests
- Connecting Prisma to a real database backend
- Adding offline caching and service worker support

---

## 📚 Notes

This README is intended to document the full structure and usage of the RailGaadi project. Adjust the environment variable settings, API endpoints, and service integrations to match your own deployment environment.
