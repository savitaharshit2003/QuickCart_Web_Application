# QuickDash — Hyperlocal Quick-Commerce Web App

A Blinkit/Zepto-inspired **frontend-only ReactJS + TypeScript** hyperlocal quick-commerce web application featuring dark-store pin-code serviceability, multi-variant catalog & instant search, persistent cart with atomic client-side stock decrement, live order tracking, and a protected admin console.

## Features

- **Hyperlocal Dark-Store & Pin-Code Serviceability**
  - Select or enter a 6-digit delivery pin code to map to the nearest dark store (`Koramangala Hub #12`, `Indiranagar Express #04`, `Hauz Khas Micro-Hub #09`) with zone-specific ETAs and live stock counts.
  - Explicit unserviceable pin-code fallback banner with quick-switch options.
  - Mid-session zone switch reconciliation modal if cart items differ in availability at the newly selected dark store.
- **Catalog, Variants & Instant Search**
  - Categories and subcategories with dedicated category pages (`/category/:slug`).
  - Unit variants per product (e.g., `500 g`, `1 kg`, `500 ml`, `1 L`) with independent MRP, offer price, discount badge, and per-store stock limits.
  - Instant header search with recent searches and inline `ADD` / `- qty +` quantity controls.
- **Persistent Cart, Billing & Atomic Checkout**
  - `localStorage`-persisted cart (`quickdash-state-v1`) with slide-over drawer and sticky mobile cart bar.
  - Free-delivery progress meter, promo codes (`FIRST50`, `QUICK10`), and itemized bill breakdown (item MRP vs. offer total, delivery fee, handling fee, coupon discount, total savings).
  - Saved delivery addresses with add/delete support and pin-code alignment validation.
  - **Atomic stock decrement** on order placement: validates every cart SKU against live dark-store inventory before committing the order (all-or-nothing guard).
- **Order History & Live Order Tracking**
  - Order history (`/orders`) and live 4-stage tracking (`/orders/:orderId`): `Placed` → `Packed` → `Out for Delivery` → `Delivered`.
  - Cross-tab synchronization via `BroadcastChannel` and `storage` events so status updates in `/admin` reflect live in open tracking tabs.
- **Protected Admin Console (`/admin`)**
  - Client-side session guard (demo passcode: `1234`).
  - **Order Queue:** Filter orders by status and advance fulfillment stages.
  - **Dark-Store Inventory:** Update per-store SKU stock, bulk restock (`+10`), or mark items out of stock.
  - **Products & Variants:** Create or edit products, categories, and unit variants.

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **React Router v6**
- **Zustand** (`persist` middleware)
- **Lucide React**
- **CSS Design Tokens + CSS Modules**

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build
```

## Demo Credentials & Test Data

- **Serviceable Pin Codes:**
  - `560034`, `560095`, `560047` — Koramangala Hub #12 (`9 mins`)
  - `560038`, `560008`, `560001` — Indiranagar Express #04 (`11 mins`)
  - `110016`, `110001`, `110029` — Hauz Khas Micro-Hub #09 (`10 mins`)
- **Unserviceable Test Pin Code:** `999999` (or any unmapped 6-digit pin code)
- **Promo Coupons:** `FIRST50` (₹50 off on ₹249+), `QUICK10` (10% off up to ₹75 on ₹149+)
- **Admin Passcode:** `1234`
