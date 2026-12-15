# Lockstep Web & Mobile PWA (`lockstep-frontend`)

**Lockstep Frontend** is an installable Progressive Web App (PWA) built with **Angular v22**, **Signals**, **Tailwind CSS**, and **@spartan-ng/helm**. It serves as the client interface for the **Lockstep** C++20 double-entry financial ledger engine, providing multi-currency wallet management, P2P transfers, public payment-link checkout, social bill splitting, savings goal vaults, monthly budgets, and real-time Server-Sent Events (SSE) telemetry.

## Live Architecture & Security Flow

```mermaid
flowchart LR
    subgraph Browser ["Browser / Home-Screen PWA (Angular v22)"]
        UI["Feature Views & Signals<br/>(Ledger, Links, IOUs, Goals, Budgets)"]
        Crypto["DeviceCryptoService<br/>(Web Crypto HMAC-SHA256)"]
        Interceptor["Auth & Signing Interceptor<br/>(JWT Refresh + Idempotency-Key)"]
        Stream["LiveStreamService<br/>(Authenticated fetch ReadableStream)"]
    end

    API["Lockstep C++20 API<br/>(Drogon on Cloud Run)"]

    UI --> Interceptor
    Interceptor <--> Crypto
    Interceptor -->|"Authorization + X-Timestamp + X-Device-Signature"| API
    Stream <--> Crypto
    Stream <-->|"GET /v1/stream (text/event-stream)"| API
```

## Key Engineering Highlights

* **Browser-Native Cryptographic Request Signing:** Uses the browser's `SubtleCrypto` Web Crypto API (`DeviceCryptoService`) to generate and store a per-device signing key. An HTTP interceptor automatically attaches `X-Timestamp` and a lowercase hex `HMAC-SHA256` `X-Device-Signature` (`<METHOD>:<PATH>:<TIMESTAMP>`) to every authenticated API request.
* **Automatic Single-Use Token Rotation:** Handles 401 token expirations transparently by rotating single-use refresh tokens (`POST /v1/auth/refresh`) and queuing concurrent in-flight requests until the new session pair is established.
* **Authenticated Server-Sent Events (`fetch` + `ReadableStream`):** Because native browser `EventSource` does not support custom authentication headers, `LiveStreamService` streams `GET /v1/stream` over `fetch()` + `ReadableStream`, parses SSE frames (`transfer.settled`, `link.paid`, `budget.exceeded`, `iou.settled`), ignores `: ping` keepalives, and reconnects with exponential backoff.
* **Integer Minor-Unit Precision:** All financial inputs (`MoneyInputComponent`) and formatters (`MinorCurrencyPipe`) operate strictly on integer minor units (`KES` cents / `USD` cents), matching the backend's `int64_t` ledger representation without floating-point drift.
* **Installable Mobile PWA Experience:** Configured with `manifest.webmanifest` (`display: standalone`), iOS Safari standalone meta tags, viewport safe-area insets (`env(safe-area-inset-*)`), and custom GPU-composited isometric SVG loading animations (`LockstepLoaderComponent`).

## Feature Modules

| Route | Module | Capabilities |
| :--- | :--- | :--- |
| `/login`, `/register` | **Auth & Onboarding** | Account creation, device key provisioning, and PIN-protected session management. |
| `/wallet` | **Double-Entry Ledger** | `MAIN` & `VAULT` balance cards, paginated ledger entries, P2P/internal/income/expense transfers, and PIN-verified reversals. |
| `/pay/:code` | **Public Checkout** | Unauthenticated payment-link resolution (`GET /p/{code}/info`) and authenticated wallet settlement (`POST /p/{code}/pay`). |
| `/wallet/lending` | **Social IOUs & Splits** | Track `LENT` / `BORROWED` IOUs, generate multi-participant bill splits, and record wallet or external-cash repayments. |
| `/wallet/budgets` | **Budgets & Tagging** | Create custom color-coded transaction tags and monthly category/tag budgets with threshold alerts. |
| `/wallet/goals` | **Savings Goals** | Create dedicated `VAULT`-backed savings goals, contribute or withdraw funds with PIN authorization, and track progress. |
| `/wallet/automation` | **Schedules & Webhooks** | Configure recurring standing orders, register HMAC-signed webhook endpoints, inspect delivery logs, and monitor live SSE events. |

## Tech Stack

* **Framework:** Angular v22 (Standalone Components, Angular Signals, Functional Guards & Interceptors)
* **UI & Styling:** Tailwind CSS, `@spartan-ng/helm` primitives, `@ng-icons/lucide`, custom isometric SVG brand loader
* **Security & Realtime:** Web Crypto API (`SubtleCrypto`), `fetch()` `ReadableStream` SSE client
* **Deployment:** Cloudflare Pages (`ng build` static SPA with fallback routing)

## Local Development

### Prerequisites

* Node.js 20+ and npm 10+
* Running instance of the [Lockstep C++20 Backend](https://github.com/kamwaro/lockstep) at `http://localhost:8080`

### Setup & Run

```bash
# Install dependencies
npm install

# Start the development server (proxies /v1 and /p to localhost:8080)
npm start
```

Open `http://localhost:4200` in your browser.

### Production Build

```bash
npm run build
```

Outputs the optimized production bundle to `dist/lockstep-frontend/browser`.