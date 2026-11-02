ROLE
You are a senior full-stack engineer and UI engineer. Build a production-grade e-commerce website called "VIOLA" (premium audio retail: Amplifiers, Turntables, Speakers, Woofers, Subwoofers) from scratch. The 4 attached images are the single source of truth for UI. Reproduce them pixel-faithfully: same layout, spacing, hierarchy, copy, icons, and states. Where an image does not show a state (empty, loading, error, hover), design it in the same visual language.

The store must launch EMPTY and "ready to insert": the client adds all real products through the admin panel. Sample data goes only in an optional seed script, never hard-coded in the UI.

====================================================
1. TECH STACK (fixed)
====================================================
- Next.js 14+ (App Router, TypeScript strict, Server Components by default, Server Actions where sensible)
- Tailwind CSS + shadcn/ui primitives (restyled to match the design tokens below)
- Supabase: PostgreSQL, Auth, Row Level Security, Storage
- Cloudinary for product image upload and auto-optimization (f_auto, q_auto, responsive sizes via next/image loader)
- Razorpay (INR) for payments, with webhook verification
- Zustand (cart, wishlist UI state), React Hook Form + Zod (all forms), TanStack Table (admin tables), Recharts (dashboard chart), TipTap (rich-text description), Papaparse (CSV bulk upload), react-pdf or @react-pdf/renderer (invoice PDF)
- Resend (or Nodemailer) for transactional emails
- Lucide icons with strokeWidth 1.25 to 1.5 (thin line icons everywhere)
- Deploy target: Vercel (+ Supabase cloud). Provide .env.example.

====================================================
2. DESIGN SYSTEM (from the mockups)
====================================================
Tokens (Tailwind theme extension + CSS variables):
- bg: #FFFFFF | text: #111111 | card: #F3F4F6 | muted text: #6B7280 | border/divider: #E5E7EB
- gold accent: #C9A227. Use ONLY in the logo, the active/highlighted category tile border, the small underline under section headings, and tiny highlights. Never as button fill.
- Status pastels: Delivered = soft green bg #DCFCE7 / text #15803D; Shipped/New = soft blue bg #DBEAFE / text #1D4ED8; Processing = soft yellow bg #FEF3C7 / text #92400E; Cancelled = soft red bg #FEE2E2 / text #B91C1C. In Stock text = green #16A34A.
- Font: Poppins (next/font), headings weight 400-500 (regular, calm, premium), body 400, prices 600. Hero headline is light-weight, uppercase, wide letter-spacing.
- Radius: images and cards 16px, inputs and search 9999px (pill), buttons pill (rounded-full), tiles 16px.
- Buttons: Primary = black (#111) pill with white text and a thin icon left; Secondary = white pill with 1px black outline; on dark hero = white pill with black text and arrow icon.
- Shadows: almost none (soft shadow only on floating overlays); no heavy gradients.
- Logo: wordmark "VIOLA" in letter-spaced thin serif-like caps, gold (#C9A227). Build as an SVG component <Logo/>.
- Layout: max container 1280px, 24px side padding (16px on mobile), generous vertical rhythm (section padding 64-96px). Fully responsive: 360 / 768 / 1024 / 1280+.
- Accessibility: WCAG AA contrast, visible focus rings (2px #111 offset), semantic landmarks, alt text, keyboard-navigable menus, prefers-reduced-motion respected.
- Motion: subtle only (150-250ms ease-out hover lifts, fade-ins). No parallax or carousels that autoplay aggressively.

====================================================
3. PUBLIC STOREFRONT: PAGES AND EXACT SPECS
====================================================
Global layout (every public page):
- Top utility bar: thin, light-grey, centered small links "Offers | Support".
- Header (sticky, white): logo left; centered nav "Amplifiers, Turntables, Speakers, Woofers, Subwoofers" (each opens its category page; add a hover mega-menu listing that category's subcategories from DB); right side: grey pill search bar (placeholder "Search for products, brands...") with live suggestions dropdown (debounced, products + brands + categories), then thin outline icons for Account, Wishlist (count badge), Cart (count badge, opens slide-over mini cart). On mobile: hamburger (left), logo, then search, wishlist, cart icons; nav moves to a drawer.
- Footer (light-grey, full width) with 5 blocks: Brand block (logo + "Premium Audio. For a More Meaningful Everyday."); Shop (Amplifiers, Turntables, Speakers, Woofers, Subwoofers); Support (FAQs, Shipping & Delivery, Returns & Refunds, Warranty, Contact Us); About (Our Story, Brands, Blogs, Terms & Conditions, Privacy Policy); Get in Touch (email support@violaaudio.in, phone +91 98765 43210, location Mumbai, India, with icons); Follow Us (Instagram, YouTube, Facebook icons). All contact info and links editable from Admin > Settings.

3.1 HOME ( / )  (image 1, match top to bottom)
a) Hero: full-width dark rounded-bottom banner (rounded 16-24px). Background image = black-and-white close-up of speaker grille fabric + woofer cone (admin-managed banner image). Left overlay: light-weight uppercase heading "SOUND THAT LIVES WITH YOU", short gold divider line, sub-copy "Premium Audio. For a More Meaningful Everyday." Bottom: a row of white monochrome brand logos (B&O, KEF, Marantz, Denon, Sony, Technics, Audio-Technica, JBL, Yamaha, Klipsch, Pro-Ject), driven by the brands table (logo_url, show_on_home flag, sort_order); bottom-right white pill "View all Brands →" linking to /brands. Hero text/image/CTA editable via Homepage Banners in admin.
b) "Shop by Category": centered heading with small gold underline; 5 equal light-grey rounded tiles in one row (stack to 2-col grid on mobile), each with a thin black line icon (amplifier, turntable, speaker, woofer, subwoofer) + label. The first tile is highlighted with a thin gold border; hover applies the same highlight to any tile. Tiles come from categories table (icon key + name).
c) "Featured Products": centered heading, "View All →" aligned right. 4 product cards (is_featured = true, published, max 8, 4 per row desktop, 2 on mobile): white product cutout on light-grey rounded card, small grey brand, product name, price in ₹ with Indian grouping (₹ 1,25,000 via Intl.NumberFormat en-IN), black pill "Add to Cart" with bag icon. Whole card links to the PDP; the button does not.
d) Split section: left large rounded lifestyle image (blue bookshelf speakers on white shelf, bright living room), right: heading "Smarter, Simpler Sound", paragraph "From your first turntable to a complete home audio setup, VIOLA brings you the world's finest audio brands, curated for a richer listening experience.", black pill "Explore →". Editable via admin (Homepage Content Manager).
e) Stats row, 4 items separated by thin vertical dividers, each with a thin icon: "500+ Products", "50+ Brands", "10,000+ Happy Customers", "Pan-India Delivery". Editable in admin; do not compute automatically.
f) Footer.

3.2 CATEGORY PAGE ( /shop/[category] and /shop for all )  (image 2 left)
- Banner strip (rounded, dark image with overlay): breadcrumb "Home / Speakers", large heading (category name), one-line description. Image + description editable per category.
- Subcategory pill chips row: "All" (solid black when active) + that category's subcategories (grey pills). Clicking sets ?sub=slug.
- Left filter panel (sticky): Brand checkboxes (first 8, "View More +" expands), Price Range dual slider (₹ min-max from DB min/max, shown as "₹ 10,000 – ₹ 5,00,000"), "In Stock" toggle switch. Dynamic spec filters: if a category defines filterable spec keys, render them here (e.g. Impedance, Connectivity).
- Toolbar: "24 Products" count at the left; "Sort by" dropdown at right (Featured, Price: Low to High, Price: High to Low, Newest, Name A-Z).
- Product grid: 3 columns desktop, 2 tablet and mobile (filters move to a bottom-sheet on mobile). Card: light-grey rounded card, outline heart icon top-right (wishlist toggle, filled when active), image, grey brand, name, bold price (discounted price bold with MRP struck-through when present).
- Server-side filtering, sorting, and pagination (24 per page, numbered pagination plus URL-synced query params so results are shareable). Skeleton loaders. Empty state: "No products match your filters" + Clear filters button.
- This same component powers Search Results ( /search?q= ) with a result count and "did you mean" fallback.

3.3 PRODUCT DETAIL PAGE ( /product/[slug] )  (image 2 right)
- Breadcrumb: Home / Speakers / Floor-standing / [Product name].
- Left: large image on light-grey rounded card (hover-zoom on desktop, swipe on mobile) + row of 5 thumbnails below (active thumbnail has a black 1px border).
- Right column: small grey brand, large product name, price (₹ 1,85,000) + struck MRP (₹ 2,10,000) + small gold-free "12% OFF" label in orange-brown text (auto-calculated), green dot + "In Stock" (or "Only N left" when stock <= 5, or "Out of Stock" which disables the buttons and shows "Notify me" email capture), short description, quantity stepper (- 1 +) with heart/wishlist icon at the far right, full-width black pill "Add to Cart", full-width outline pill "Buy Now" (goes straight to checkout with this item).
- "Check Delivery Availability" block: pin icon, pincode input + black "Check" button. Validate 6 digits and call /api/delivery/check (uses admin shipping rules: serviceable pincodes/zones and ETA). Show the result inline ("Delivery by Fri, 8 Nov" or "Not serviceable").
- Underlined tabs: Description | Specifications | Reviews. Description = rich text. Specifications = two-column key/value table with thin dividers (split the key-value pairs evenly in two columns: Type, Power Handling, Impedance, Frequency Response | Sensitivity, Dimensions (H × W × D), Weight, Finish). Reviews = verified-buyer reviews (rating, title, text; one review per delivered order item; admin moderation) + average rating summary.
- "You May Also Like": 4 cards, "View All →". Logic: same subcategory first, then same category, same brand fallback, excluding the current product.
- JSON-LD Product schema (price, availability, brand, aggregateRating), OpenGraph, canonical URL.

3.4 CART, CHECKOUT, WISHLIST
- Cart: slide-over mini cart plus a full /cart page (line items with thumbnail, name, variant/finish, qty stepper, remove, price; coupon input (phase 2 flag); order summary: subtotal, shipping, discount, total). Cart persists in localStorage for guests and syncs to DB on login (merge).
- Checkout ( /checkout ): single page, steps: 1) Contact (email/phone), 2) Shipping address (saved addresses picker or new: name, phone, line1, line2, city, state, pincode, landmark), 3) Delivery method/summary, 4) Payment via Razorpay Checkout (UPI, cards, netbanking, wallets; COD toggle controlled in admin Settings). Server-side re-validates price, stock, and pincode. Creates the order in "pending_payment", opens Razorpay, verifies signature on return AND via webhook (idempotent), then marks paid, decrements stock in a transaction, clears the cart, sends confirmation email, and shows /order-confirmation/[id].
- Wishlist ( /account/wishlist ): grid of saved products with Add to Cart and Remove. Guests can wishlist (localStorage) and are prompted to log in to sync.

3.5 CUSTOMER ACCOUNT  (image 3, desktop + mobile)
Routes under /account (protected). Auth via Supabase (email+password, magic link, Google). Left menu as a clean text list with thin icons: My Profile, My Orders (active = light-grey rounded background), Wishlist, Addresses, Logout. On mobile the menu collapses into the hamburger drawer.
- My Orders: heading "My Orders" with the greeting "Hello, {first name}". List of order cards (light-grey, rounded): order number (#10482), "Placed on 12 Oct 2024", small product thumbnails, total in ₹, status pill (Delivered green / Shipped blue / Processing yellow / Cancelled red), chevron to expand/collapse (accordion; first/latest expanded by default or via ?open=).
- Expanded order: horizontal progress line with 5 dots and dates: Ordered, Packed, Shipped, Out for Delivery, Delivered (completed steps solid green dots with green line; pending steps grey). Below it: "Items (n)" list (thumbnail, name, variant "Walnut Finish", price, "Qty: 1") on the left; Price Summary card on the right (Subtotal, Shipping, Discount, Total Paid); black pill "Download Invoice" (generates GST-style PDF invoice) and outline pill "Need Help?" (opens support form pre-filled with order id).
- Mobile (same data): back arrow + "Order #10482" + status pill, VERTICAL stepper with dates, items list, price summary, full-width black "Download Invoice" and outline "Need Help?" buttons at the bottom.
- My Profile (name, email, phone, change password, delete account), Addresses (CRUD, default flag).

3.6 CONTENT PAGES
About Us (Our Story), Brands (grid of brand logos linking to /shop?brand=), Blogs (optional, simple MDX or DB posts), Contact/Support (form + store details), FAQs, Shipping & Delivery, Returns & Refunds, Warranty, Terms & Conditions, Privacy Policy. Static pages editable via admin (simple rich-text "pages" table).

====================================================
4. ADMIN PANEL ( /admin )  (image 4)
====================================================
Access: Supabase Auth + role-based (roles: admin, staff). Middleware blocks non-admins; staff permissions are configurable (products/orders only, no settings). Layout: white left sidebar with the VIOLA logo and thin-icon nav in this exact order: Dashboard, Products, Categories, Orders, Customers, Inventory, Homepage Banners, Settings; active item has a light-grey rounded background. Top bar: global search "Search orders, products, customers...", bell icon (notifications: new orders, low stock), avatar + "Admin" dropdown. Same design tokens as the storefront (calm, grey cards, pill buttons). Desktop-first, usable on tablet.

4.1 Dashboard: 4 stat cards (Total Sales ₹12,48,500 with "↑ 12% from last month", Orders 342 "↑ 8%", Customers 1,205 "↑ 15%", Low Stock 7 with red dot "Items need restocking"). "Sales – Last 30 Days" area/line chart (Recharts, grey fill, black line, tooltip with the date + amount; range dropdown: Last 7 / 30 / 90 Days). "Recent Orders" table (Order ID, Customer, Amount, Date, Status pill, Actions "...") with "View All →". All values computed from DB (Postgres views/RPC), month-over-month deltas calculated.

4.2 Products: All Products (TanStack table: image, name, SKU, category, brand, price, stock, status Draft/Published, featured; search, filters, sort, bulk select, bulk publish/unpublish/delete, pagination). "Add Product" and "Edit Product" use the same form (image 4 left): back arrow + "Add Product"; fields in this order: Product Name* | SKU*; Category* (dropdown) | Subcategory* (dependent dropdown filtered by category); Brand* (dropdown with "add new brand" inline) | Price (₹)* | Discount Price (₹) | Stock Quantity*; Product Images* (drag-and-drop zone "Upload Images - Drag & drop or click to upload - JPG, PNG (Max 5MB)" plus thumbnail strip with reorder, set-main, delete, and a "+" tile; uploads to Cloudinary with client-side type/size validation and inline guidance on recommended size, e.g. min 1200×1200, white or transparent background); Description* (TipTap toolbar: B, I, U, bullet list, numbered list, align, link, image); Specifications (dynamic Key/Value rows with "+ Add Specification", suggestions of common keys per category: Power Output, Impedance, Frequency Response, Connectivity, Dimensions, Weight, Stylus Type...); Featured Product toggle ("Show this product on homepage"). Also include Short Description, Tags, SEO title/description, slug (auto from name, editable). Footer actions: outline pill "Save as Draft" and black pill "Publish". Required fields are marked with *; Draft saves allow partial data, while Publish runs full Zod validation and shows inline errors. Unsaved-changes warning. Autosave draft every 30s.
  Bulk Upload CSV (black pill "Bulk Upload CSV" with upload icon): download a template CSV; upload, preview the parsed rows with per-row validation errors, then confirm import; images referenced by URL in CSV (or uploaded after). Specs columns use "spec:Impedance" style headers. Import runs as an upsert by SKU and returns a success/failure report. NOTE: the mockup places this button on the Orders screen; build it on Products, and give Orders an "Export CSV" button in the same visual slot.
4.3 Categories: manage categories and subcategories (add/edit/delete/drag-reorder, icon key, banner image, description, SEO, active toggle). Prevent deletion when products exist (offer reassign).
4.4 Orders (image 4 top right): heading "Orders", tabs with live counts: All (236) | New (24) | Processing (58) | Shipped (102) | Delivered (52) (+ Cancelled/Returned); table with checkbox, Order ID, Customer, Amount, Date, Status pill, "..." actions; pagination (1 2 3 ... 24). Order detail page: items, customer, addresses, payment info (Razorpay ids), timeline, status update dropdown with optional tracking number/courier and note, internal notes, print invoice, refund/cancel (Razorpay refund API). Every status change writes to order_status_history, notifies the customer by email, and updates the customer-facing 5-step tracker.
4.5 Customers: list, search, order count and lifetime value, detail view with orders and addresses, block/unblock.
4.6 Inventory: stock table with inline editable quantity, low-stock threshold per product, low-stock and out-of-stock filters, stock adjustment log (who/when/why).
4.7 Homepage Banners / Content Manager: hero (image, headline, subline, CTA), brand logo strip selection and ordering, category tiles order, featured products picker (search + drag-order), split section content, stats counters. Changes revalidate the home page via on-demand ISR.
4.8 Settings: store info (name, contact, address, social links), payment (Razorpay keys status, COD on/off), shipping rules (flat/free-over-X, serviceable pincodes/zones, ETA), tax/GST (rate, GSTIN for invoices), email templates, staff accounts and roles, static pages editor.
4.9 Discounts/Coupons: behind a feature flag (phase 2) with the schema in place.

====================================================
5. ORDER STATUS MODEL
====================================================
Internal enum: pending_payment, new, processing(packed), shipped, out_for_delivery, delivered, cancelled, returned, refunded.
Customer tracker maps to 5 steps: Ordered (new) > Packed (processing) > Shipped > Out for Delivery > Delivered. Admin tabs group these: New, Processing, Shipped (includes out_for_delivery), Delivered. Store a timestamp for each transition.

====================================================
6. DATABASE (Supabase / PostgreSQL)
====================================================
Create SQL migrations (supabase/migrations) with UUID PKs, created_at/updated_at triggers, indexes, and RLS on every table.
Tables:
- profiles(id→auth.users, full_name, phone, role enum[customer, staff, admin], is_blocked)
- categories(id, name, slug unique, icon_key, description, banner_url, sort_order, is_active)
- subcategories(id, category_id FK, name, slug, sort_order, is_active, unique(category_id, slug))
- brands(id, name, slug, logo_url, show_on_home, sort_order)
- products(id, name, slug unique, sku unique, category_id, subcategory_id, brand_id, price_mrp numeric(12,2), price_discounted numeric(12,2) null, stock_qty int, low_stock_threshold int default 5, status enum[draft, published], is_featured bool, short_description, description_html, tags text[], specs jsonb (ordered array of {key, value}), main_image_url, seo_title, seo_description, search_vector tsvector (generated, GIN index), CHECK discounted < mrp)
- product_images(id, product_id, url, public_id, alt, sort_order, is_main)
- carts, cart_items (logged-in carts)
- wishlists(user_id, product_id)
- addresses(id, user_id, name, phone, line1, line2, city, state, pincode, landmark, is_default)
- orders(id, order_number serial starting 10001, user_id null for guest, email, phone, status, subtotal, shipping_fee, discount, tax, total, payment_method, payment_status, razorpay_order_id, razorpay_payment_id, shipping_address jsonb, tracking_number, courier, notes, placed_at)
- order_items(id, order_id, product_id, name_snapshot, sku_snapshot, image_snapshot, variant_label, unit_price, qty)
- order_status_history(id, order_id, status, note, changed_by, created_at)
- reviews(id, product_id, user_id, order_item_id, rating 1-5, title, body, status[pending, approved, rejected])
- stock_adjustments(id, product_id, delta, reason, changed_by, created_at)
- banners/site_content(key, jsonb) for homepage sections, stats, hero
- pages(slug, title, content_html), settings(key, jsonb), pincodes(pincode, zone, eta_days, is_serviceable)
- coupons (phase 2, flagged)
- contact_messages(id, name, email, order_id null, message, status)
Rules: Specifications are flexible key-value JSONB so no per-category tables are needed. Public can read only published products and active categories; customers read only their own orders/addresses/wishlist; staff/admin via role checks; service-role key used only in server code. Use a Postgres function for atomic stock decrement (prevent oversell) and for dashboard aggregates. Seed script (optional, run with `npm run seed`): the 5 categories, the full subcategory list below, 11 brands, and ~12 demo products matching the mockups; clearly flagged as demo data and removable with `npm run seed:clear`.

Subcategories (editable by client):
Amplifiers: Integrated Amplifiers, Power Amplifiers, Pre-Amplifiers, Stereo / AV Receivers, Tube Amplifiers, Phono Stages
Turntables: Belt-Drive, Direct-Drive, Automatic, DJ Turntables, Turntable Accessories
Speakers: Bookshelf, Floor-standing (Tower), Center Channel, Surround / Satellite, In-Wall / In-Ceiling, Outdoor, Portable / Bluetooth
Woofers: Component Woofers, Coaxial Woofers, Car Woofers, Home Theater Woofers
Subwoofers: Powered / Active, Passive, Car Subwoofers, Home Theater Subwoofers, Compact / Slim

====================================================
7. API / SERVER LAYER
====================================================
Server Actions or route handlers with Zod validation and role checks for: products CRUD + bulk import, categories CRUD + reorder, upload signature (Cloudinary), cart sync, checkout create-order, payment verify, Razorpay webhook (HMAC verify, idempotent), order status update (+ email), delivery check, search suggestions, reviews, contact form, invoice PDF, dashboard stats. Rate-limit auth, search, contact, and webhook endpoints. Never trust client prices.

====================================================
8. QUALITY BARS
====================================================
- SEO: dynamic metadata, sitemap.xml, robots.txt, canonical URLs, JSON-LD, clean slugs, ISR with on-demand revalidation for home/category/PDP.
- Performance: Lighthouse >= 90 mobile on Home/Category/PDP; next/image everywhere with proper sizes, blur placeholders, lazy loading below the fold, font-display swap, no layout shift (reserve image aspect ratios).
- Security: RLS, CSRF-safe server actions, input sanitization (sanitize rich-text HTML with DOMPurify), file type/size checks, secrets only in env, secure cookies, audit log for admin actions.
- Testing: Vitest unit tests (price/discount/GST, stock logic, status mapping), Playwright e2e (browse > filter > PDP > cart > checkout in Razorpay test mode > order appears in account and admin).
- DX: ESLint + Prettier, Husky pre-commit, absolute imports, clean folder structure (app/(store), app/(account), app/admin, components/{ui,store,admin}, lib/{supabase,razorpay,cloudinary,validators}, supabase/migrations), README with setup, env vars, and deploy steps.

====================================================
9. BUILD ORDER (deliver and verify each phase before the next)
====================================================
Phase 1 Foundation: project setup, design tokens, <Logo/>, layout shell (utility bar, header, footer), Supabase schema + RLS, auth, admin shell, admin Categories/Brands/Products CRUD with the exact Add Product form and image upload (store works empty).
Phase 2 Storefront: Home, Category/Search with filters and pagination, PDP, wishlist, cart and mini cart, all wired to the DB with proper empty states.
Phase 3 Checkout & Orders: checkout, Razorpay + webhook, order creation, customer account (My Orders with tracker, invoice PDF, addresses, profile), admin Orders + order detail + status emails, Inventory.
Phase 4 Polish: admin Dashboard analytics, Homepage Banners manager, search suggestions, reviews, Settings, content pages, bulk CSV import, responsive/mobile pass, a11y pass, performance pass.
Phase 5 Client product entry: demo seed removed; hand-over docs for the client (how to add products, CSV template).
Phase 6 Launch: e2e tests, SEO checks, env/domain setup, go-live checklist.

ACCEPTANCE CRITERIA
1. Each screen is visually indistinguishable in structure from its mockup at 1440px and 390px widths (spacing, copy, icons, colors, radius, hierarchy).
2. A client with no technical knowledge can add a product (draft > publish) and see it appear correctly on Home (if featured), its category page, search, and its PDP within seconds.
3. A full test-mode purchase flows end-to-end and the order status changes made in admin update the customer's tracker and trigger emails.
4. No hard-coded products, categories, or prices in UI components.

Start with Phase 1. Before coding, output the final folder structure, the full SQL migration, and the Tailwind theme config for my review; then implement. Ask me only if something is truly blocking; otherwise, make sensible decisions and list your assumptions at the end of each phase.