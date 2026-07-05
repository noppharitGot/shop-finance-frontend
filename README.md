# Shop Finance Frontend

Next.js frontend for the shop finance system.

## What it does
- Login and session handling
- Dashboard and summary views
- Transactions pages
- Receipt review pages
- API routes that talk to the backend

## Main Paths
- `app`: Next.js app router pages and route handlers
- `app/components`: shared UI components
- `middleware.ts`: auth/session routing
- `package.json`: scripts and dependencies

## Requirements
- Node.js 20+
- npm

## Environment
Use `.env.example` as a starting point.

Important variables:
- `SHOP_FINANCE_BACKEND_URL`
- `PORT`

## Install
```bash
npm ci
```

## Run
```bash
npm run dev
```

## Build
```bash
npm run build
```

## Start
```bash
npm run start
```

## Notes
- This repo is the frontend only.
- The backend lives in `shop-finance-backend`.
- The LINE webhook lives in `shop-finance-webhook`.
