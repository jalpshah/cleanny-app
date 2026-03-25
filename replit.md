# Cleanny – Home Cleaning Booking App

A Progressive Web App (PWA) for booking home cleaning services. Installable on iPhone and Android as a home screen app.

## Features

### PWA / Mobile
- **Installable**: "Add to Home Screen" banner with iOS hint + Android auto-prompt (`PwaInstallBanner`)
- **Offline page**: `client/public/offline.html` served by service worker when no connection
- **Service worker**: Cache-first static assets, network-first navigation, auto-update on deploy
- **Native feel**: No overscroll bounce, no tap highlight, touch-action manipulation, safe-area insets, slide-up page animation

### Auth
- Replit Auth (OIDC) via `/login` branded page then `/api/login`
- All protected routes check `isAuthenticated` middleware

### Customer Portal
- **Booking flow**: 4-step (Service → Date/Time → Address → Review) with auto-calculated price
- **Dashboard**: Upcoming/past bookings, booking status, assigned cleaner name, price
- **Pay now**: Stripe payment button on pending bookings → `/payment?bookingId=X`
- **Reschedule**: Date + time picker dialog for pending/confirmed bookings
- **Reviews**: Star rating + comment after a completed clean
- **Loyalty**: 10pts per completed clean; Bronze (0–49), Silver (50–99), Gold (100+) tiers

### Cleaner Portal (`/cleaner-portal`)
- Linked via `cleaners.replitUserId` set by Admin
- Accept/Decline jobs, Check-in/Check-out with timestamps
- Earnings tab (weekly/monthly/all-time)
- Ratings tab showing all received reviews

### Admin Panel (`/admin`)
- Overview stats (pending, confirmed, on-job, completed)
- All bookings: assign cleaner, update status
- Cleaners: add/edit/deactivate, view job history
- Analytics: revenue by service type, revenue by postcode, top cleaners leaderboard
- Reviews: all customer reviews

### Payments
- Stripe (live keys) via `STRIPE_SECRET_KEY` (secret) + `VITE_STRIPE_PUBLISHABLE_KEY` (env)
- `/payment` page: collects name, email, phone, billing address, then Stripe card element
- Backend: `POST /api/stripe/create-payment-intent` → `POST /api/stripe/confirm-payment`
- On success: booking status set to `confirmed`

## Tech Stack
- **Frontend**: React + Vite + TanStack Query + Wouter
- **Styling**: Tailwind CSS + Shadcn UI (Bricolage Grotesque display, Inter body)
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Replit Auth (OIDC) + connect-pg-simple sessions
- **Payments**: Stripe (`stripe` npm + `@stripe/stripe-js` + `@stripe/react-stripe-js`)

## Brand
- Primary: `#059467` (Cleanny green)
- Accent: `#6DC595` (light green)
- Charcoal: `#58595B`
- Display font: Bricolage Grotesque; Body: Inter

## Key Files
- `client/src/pages/` — Home, Book, Dashboard, Payment, Admin, CleanerPortal, Account, Login
- `client/src/components/PwaInstallBanner.tsx` — PWA install prompt
- `client/src/hooks/use-pwa-install.ts` — install prompt hook
- `client/src/components/layout/BottomNav.tsx` — 5-tab mobile nav
- `client/src/components/layout/AppHeader.tsx` — mobile app header
- `server/routes.ts` — all API routes
- `server/storage.ts` — DatabaseStorage class
- `server/stripe.ts` — Stripe client setup
- `shared/schema.ts` — DB tables: sessions, users, bookings, cleaners, reviews
- `client/public/manifest.json` — PWA manifest
- `client/public/sw.js` — service worker (cache-first + offline fallback)
- `client/public/offline.html` — offline fallback page

## Booking Status Flow
`pending` → (pay) → `confirmed` → (cleaner accepts + checks in) → (checks out) → `completed` | `cancelled`

## PWA Installation
- **iOS Safari**: Share → Add to Home Screen (app shows a hint banner)
- **Android Chrome**: Browser shows native install prompt (app captures and shows as banner)
