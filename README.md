# VIOLA — Luxury Audiophile E-Commerce Engine

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/State-Zustand-orange?style=for-the-badge)](https://zustand-demo.pmnd.rs/)
[![Razorpay](https://img.shields.io/badge/Payments-Razorpay-0C2340?style=for-the-badge&logo=razorpay)](https://razorpay.com/)

**A production-grade, full-stack architectural implementation of an ultra-luxury audio retail platform (Amplifiers, Turntables, Speakers, Woofers, Subwoofers) built from scratch with Next.js 14 App Router, Supabase PostgreSQL with Strict RLS, and a pixel-faithful custom Design System.**

[Key Features](#key-features) • [System Architecture](#system-architecture) • [Database Topology](#database-topology) • [Admin Operations](#admin-operations) • [Deployment](#deployment)

</div>

---

## 🌟 Executive Summary

**VIOLA** is engineered as an enterprise-grade digital flagship for high-end audio retail. Designed to replicate the tactile elegance of reference Scandinavian and British audio equipment (such as *Bowers & Wilkins*, *KEF*, *Marantz*, *Pro-Ject*, and *SVS*), the platform marries an ultra-calm, luxury visual language with a resilient, transaction-safe backend architecture.

Unlike cookie-cutter storefront templates, **VIOLA launches completely unencumbered by hardcoded product state**:
- Real products are curated dynamically through a bespoke **Admin Operations Workspace**.
- Inventory deductions occur within **atomic PostgreSQL database transactions** to eliminate overselling race conditions.
- Strict **Row-Level Security (RLS)** isolates tenant data across 22 relational tables.
- Transactional GST invoices are rendered on-the-fly with computer-generated precision.

---

## 🏗️ System Architecture & Engineering Highlights

```
VIOLA Architecture Diagram
┌─────────────────────────────────────────────────────────────────────────────┐
│                       NEXT.JS 14 APP ROUTER FRONTEND                        │
│                                                                             │
│  [Server Components]           [Client Layer]          [Global Store]       │
│  • Edge SSR / ISR              • TanStack Table v8     • Zustand Cart       │
│  • SEO Structured Schema       • Recharts Analytics    • Zustand Wishlist   │
│  • Dynamic OG Meta Generation  • TipTap Rich Text      • LocalStorage Sync  │
└──────────────────────┬───────────────────────────────┬──────────────────────┘
                       │                               │
                       ▼                               ▼
┌──────────────────────────────────────┐  ┌───────────────────────────────────┐
│          API & MIDDLEWARE            │  │          EXTERNAL SERVICES        │
│                                      │  │                                   │
│  • Route Handlers (Zod Validated)    │  │  • Razorpay Checkout & Webhook    │
│  • Role-Based Access Control (RBAC)  │  │  • Cloudinary Asset Delivery      │
│  • Debounced Auto-Complete Engine    │  │  • Resend Transactional Email    │
│  • Indian Pincode ETA Resolvers      │  │  • Vercel Edge Runtime Network    │
└──────────────────────┬───────────────┘  └───────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    SUPABASE / POSTGRESQL PERSISTENCE LAYER                  │
│                                                                             │
│  • 22 Relational Tables (UUID PKs, Composite Indexes, GIN Full-Text Search) │
│  • Strict Row Level Security (RLS) on all tables                            │
│  • Atomic Functions: decrement_stock_atomic (Prevents Oversell Concurrency) │
│  • Period-over-Period Analytical Aggregators (Asia/Kolkata Day Bucketing)   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1. Atomic Concurrency Control (Zero Overselling)
In high-demand audio drop environments, traditional application-level inventory checks are susceptible to race conditions. VIOLA executes inventory reductions via a dedicated PostgreSQL stored procedure `decrement_stock_atomic(p_product_id, p_qty)`. The routine executes inside an isolated database row lock, enforcing atomic checks where `stock_qty >= p_qty` before committing, throwing structured exceptions if inventory drops to zero.

### 2. Multi-Tier Role-Based Access Control (RBAC)
Database policies strictly distinguish between anonymous shoppers, authenticated customers, store staff, and administrators:
- Public consumers can read only `published` items and `active` categories.
- Customers can access and mutate only their own orders, addresses, and wishlist vectors.
- Staff members can manage product catalogs and process fulfillment transitions without access to financial store settings or secrets.
- All `SECURITY DEFINER` functions enforce fixed `search_path = public` to prevent schema search path injection vulnerabilities.

### 3. Server-Driven Catalog Engine with URL-State Synchronization
The catalog browser (`/shop/[category]` and `/shop`) combines server-side streaming with client-side reactive filtering:
- URL parameters (`?sub=slug`, `?brand=`, `?min=`, `?max=`, `?sort=`) synchronize with the filter state, making all catalog views directly shareable and bookmarkable.
- Real-time debounced live suggestions API (`/api/search/suggestions`) powers instant header discovery for products, brands, and categories without layout shift.

---

## 🎨 Design System & Visual Tokens

The user interface reproduces luxury audiophile aesthetics strictly aligned with custom tokens:

| Token | Value | Applied To |
|---|---|---|
| **Background** | `#FFFFFF` | Global canvas, clean contrast |
| **Card / Surface** | `#F3F4F6` | Product cards, summary surfaces, order accordions |
| **Typography (Headings)** | `Poppins` (300-500) | Ultra-clean, calm, letter-spaced headlines |
| **Typography (Prices)** | `Poppins` (600) | Currency groupings with Indian standard (`₹ 1,85,000`) |
| **Gold Accent** | `#C9A227` | Brand wordmark, active category border, section dividers |
| **Delivered / Healthy** | `#DCFCE7` / `#15803D` | Completed orders, in-stock badges |
| **Shipped / In-Transit**| `#DBEAFE` / `#1D4ED8` | Active delivery transitions |
| **Processing / Low**   | `#FEF3C7` / `#92400E` | Packed status, low-stock warnings |
| **Radius Primitives**  | `rounded-2xl` (16px) & `rounded-full` (Pill) | Product image cutouts, search inputs, CTAs |

---

## 💻 Feature Breakdown

### 🛒 1. Storefront Experience
- **Interactive Hero**: 3-line headline with gold divider, high-resolution acoustic diaphragm texture, and horizontal brand strip with responsive carousel overflow.
- **Shop by Category**: 5 balanced categories with thin 1.25-stroke SVG iconography and interactive active gold highlights.
- **Product Detail Page (PDP)**:
  - 5-thumbnail image gallery with desktop hover-zoom and mobile swipe gestures.
  - Live 6-digit Indian Pincode availability validator (`/api/delivery/check`) returning dynamic delivery ETAs.
  - Underlined tabbed container: *Rich Description*, *2-Column Split Specifications Table*, and *Verified Buyer Reviews*.
  - Quantity stepper with instant wishlist synchronization.
  - Instant direct-to-checkout `"Buy Now"` and sliding mini-cart `"Add to Cart"`.
- **Cart & Single-Page Checkout**:
  - Full `/cart` page with line-item steppers and subtotal calculations.
  - Multi-step single-page checkout (`/checkout`): Contact Information, Delivery Address, and Payment gateway selection (Razorpay Online vs. Cash on Delivery).
  - Webhook verification with cryptographic HMAC signature matching.

### 👤 2. Customer Account Portal (`/account`)
- **Order Tracking**:
  - Desktop view: 5-stage horizontal timeline tracker with step timestamps: `Ordered` > `Packed` > `Shipped` > `Out for Delivery` > `Delivered`.
  - Mobile view: Vertical responsive stepper.
  - Itemized order snapshot with finish/variant tags.
- **Automated Tax Invoicing**: One-click printable GST tax invoice generator (`/api/orders/[id]/invoice`) with GSTIN (`27AABCU9603R1ZM`), HSN classification, and CGST/SGST breakdowns.
- **Address Book & Wishlist**: CRUD management of default delivery destinations and saved products.

### ⚡ 3. Admin Operations Workspace (`/admin`)
- **Executive Dashboard**:
  - 4 real-time KPI metric cards (Total Revenue, Orders, Active Customers, Low Stock alerts).
  - 30-day interactive revenue curve powered by Recharts with period-over-period percentage comparisons.
  - Recent orders preview with inline status badges.
- **Catalog Management & Add Product**:
  - Product Name, auto-slugifier, SKU, dependent category & subcategory dropdowns, and inline brand creator.
  - Drag-and-drop Cloudinary media upload strip with reordering and primary thumbnail selection.
  - TipTap rich-text description editor.
  - Dynamic key/value technical specifications builder with audio category presets.
- **CSV Bulk Import Engine**:
  - Downloadable standardized CSV template with `spec:*` metadata headers.
  - PapaParse client-side parsing with per-row validation and visual error diagnostics prior to ingestion.
- **Fulfillment Operations**:
  - Status tabs with live badge counters (`All`, `New`, `Processing`, `Shipped`, `Delivered`).
  - Fulfillment drawer for entering courier names and tracking AWB numbers, triggering transactional notifications.
- **Inventory & Stock Logs**:
  - Real-time stock level table with inline `[- / +]` quantity adjustments.
  - Quick filters for *Low Stock* (threshold <= 5) and *Out of Stock*.
  - Immutable stock adjustment audit history log.

---

## 🗄️ Database Topology

The relational model is codified under [`supabase/migrations/001_initial_schema.sql`](file:///c:/Users/HP/Desktop/VIOLA/supabase/migrations/001_initial_schema.sql):

```mermaid
erDiagram
    PROFILES ||--o{ ORDERS : places
    PROFILES ||--o{ ADDRESSES : owns
    PROFILES ||--o{ WISHLISTS : saves
    CATEGORIES ||--o{ SUBCATEGORIES : contains
    CATEGORIES ||--o{ PRODUCTS : classifies
    SUBCATEGORIES ||--o{ PRODUCTS : refines
    BRANDS ||--o{ PRODUCTS : manufactures
    PRODUCTS ||--o{ PRODUCT_IMAGES : displays
    PRODUCTS ||--o{ ORDER_ITEMS : snapshotted_in
    PRODUCTS ||--o{ REVIEWS : reviewed_by
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o{ ORDER_STATUS_HISTORY : transitions
```

---

## 🚀 Quickstart & Local Setup

### 1. Clone & Install
```bash
git clone https://github.com/Desterhub/Viola-store.git
cd Viola-store
npm install
```

### 2. Environment Setup
Copy the sample environment file:
```bash
cp .env.example .env.local
```

Configure your `.env.local` credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Database Migration
1. Navigate to the **SQL Editor** in your Supabase project.
2. Paste the contents of [`supabase/migrations/001_initial_schema.sql`](file:///c:/Users/HP/Desktop/VIOLA/supabase/migrations/001_initial_schema.sql) and execute.

### 4. Seed Mockup Catalog & Create Admin
```bash
# Seed the high-fidelity demo audio catalog into Supabase
npm run seed

# Elevate an administrator account
node scripts/create-admin.js admin@violaaudio.in AdminPassword2024! "Store Admin"
```

### 5. Launch Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) for the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) for the admin portal.

---

## 🚢 Deployment to Vercel

1. Push your repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/), select **Add New Project** and import `Viola-store`.
3. Under **Environment Variables**, provide your Supabase keys from `.env.local`.
4. Click **Deploy**. Vercel will build the production bundle with Next.js edge caching and global CDN distribution.

---

## 📄 License & Attribution

Designed and engineered with passion for authentic acoustics. Code released under the [MIT License](LICENSE).
