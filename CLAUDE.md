# honeypackers-web: handoff for Claude Code

Website for Honey Packers (corrugated boxes): Astro 7 static site on Netlify, from `rajesh-hub/templates/site`.
Overall plan: `admin/docs/online-business-plan.md`. Site, admin (`admin/`), database schema (`admin/supabase`) and box maths (`packages/box-core`) all live in this repo.

## Working with the owner
- Always ask questions as selectable choices (AskUserQuestion), never as open-ended text questions.

## Layout
- Home (`index`): light hero in the logo's colours where a CSS 3D carton turns and opens on scroll (`scripts/home.ts`,
  `styles/home.css`, colours from `--stage*` / `--orange*` / `--carton*` tokens in `brand.css`), then a catalogue laid out like a
  packaging store (owner's reference: upack.in, layout only): 3 promo banners, 6 packaging-category tiles (drawn boxes, link to
  `/shop/?ply=n` or the builder), ready-to-order tiles, service badges, FAQ. (The 3D box builder and the "Let's get started" quote band were removed from the home page,
  owner's choice 18 Dec 2026; `lib/box-builder.ts` and home.ts `builder()` stay unused. Printed boxes link to `/custom-box/?p=one`,
  die-cut mailers to the enquiry form pre-filled: `PRINTED_HREF` / `DIECUT_HREF` in site.ts.)
  Header menu bar on every page (owner's choice 16 Dec 2026, `nav` + `productMenu` in `site.ts`): Home · Products ▾ (dropdown: By
  strength 3 / 5 / 7 ply, By type die-cut mailer / printed / custom size, each with a photo, + View all boxes) · Custom size ·
  Bulk & enquiries ("Enquiries" on phones). Photos in `public/images/boxes/box-<name>.webp` (800×500) and `-thumb.webp` (192×120):
  free Pexels / Unsplash photos (licence: free commercial use, no credit), cropped so no other company's branding shows;
  Printed boxes is a rendered carton (`carton3d` `snapshot(..., { print })`). Replace with the owner's own photos when available.
  Home promo banners and category tiles use the same photos.
- Home top (owner's choice 16 Dec 2026): the 3D scroll hero and the carton following down the page are hidden (`showHero = false`
  in index.astro; home.ts `motion()` runs without them, keeping the chapter slide-ins and the box calculator's 3D preview).
  In their place: a carousel (`.hc`, home.ts `carousel()`): one big slide per box type from `productMenu` (photo `box-<name>-lg.webp`,
  lowest box price for ply types), arrows, dots, swipe, autoplay every 6 s only while on screen and the page is still; then a
  sliding row of every ready box (`.prow`, `productTile(..., { buy: true })`: Add + Buy now, which goes straight to checkout).
  Logo `public/honey-packers-logo-header.webp` (cropped from `honey-packers-logo-precision.webp`), PNG icons, `site.webmanifest`, OG image.
- Storefront: `src/pages`: `index` (home), `shop` (grid + filters/sort/search), `products/[slug]` (static product pages) +
  `product/` (any product by `?p=`), `checkout` (one page: boxes, delivery, inline SMS sign-in + details, pay), `custom-box`, `account`,
  `contact`, `thanks`, `privacy`, `terms`, `refund`, `shipping` (policy pages Razorpay checks; linked in the footer and checkout), `404`. `public/_redirects`: `/cart/` → `/checkout/`, `/products/` → `/shop/`, `/box-strength-calculator/` (removed, owner's choice) → `/custom-box/`.
- Shared UI: `components/Header.astro` (promo strip, search, menu, account, cart badge), `components/CartDrawer.astro` (<dialog> mini cart),
  `components/Footer.astro` (trust strip + footer). `lib/icons.ts` (inline SVG), `lib/catalog.ts` (products + price list loaded once per page,
  `productHref`, `fromPrice`), `lib/product-card.ts` (`productTile`), `lib/product-page.ts` (`productPageHtml`, `initProductPage`, `productJsonLd`),
  `lib/add-to-cart.ts`, `scripts/product.ts`, `scripts/checkout.ts`.
- 3D carton (owner's choice 11 Nov 2026: the same realistic box everywhere): `lib/carton3d.ts` (three.js, pinned 0.186.1) builds a
  regular slotted carton (side flaps fold in first, long flaps meet in the middle, tape along the join and down the short sides,
  clean kraft board drawn on canvases, prints / customer artwork as pictures on the sides via box-core `SIDE_CORNERS`).
  Company logo (owner's choice 18 Dec 2026): `setCartonLogo(url)` prints it (white ground keyed out, ink on kraft) on the front and back of
  every carton that has no buyer artwork; the site sets `lib/carton-logo.ts` (`/honey-packers-logo-precision.webp`), the admin
  `admin/public/carton-logo.webp`; BoxBook sets none (separate product).
  Its camera matches box-core `project()` (radius 96 in the 360 × 290 picture, distance 6), so the SVG size lines line up.
  Used by: `scripts/hero-3d.ts` (hero + the box following down the home page, Honey Packers print, opens on scroll; also the home
  box calculator preview `.bb__stage`, plain, rebuilt when its --bw/--bh/--bd change);
  `scripts/carton-tiles.ts` (loaded on every page by `Base.astro`: swaps each `svg[data-carton]` tile for a rendered picture
  when it nears the screen, one hidden renderer); `lib/carton-live.ts` (product page + custom box: live canvas behind the
  draggable SVG, which then draws only the size lines, `boxSvgInner(..., bare = true)`). Without WebGL the SVG / CSS boxes stay.
  The calculator in the admin and BoxBook shows it as a still picture that follows L / W / H and never turns (owner, 30 Dec 2026: staff only need the calculation).
  The admin's Calculator (`admin/src/Box3D.tsx`) and the BoxBook repo use identical copies (`admin/src/lib/carton3d.ts`,
  `BoxBook/src/lib/carton3d.ts`): change all three together.
- Theme: `lib/theme.ts` `brandColor(PUBLIC_BRAND_COLOR)` (presets or hex, darkened to 4.5:1 for white text); `Base.astro` sets `--brand`;
  every colour in `brand.css` is mixed from `--brand`.
- `src/scripts/configurator.ts`: all price-page logic (no framework). `src/lib/box-svg.ts`: 3D box as an SVG string (box-core geometry,
  colours via CSS classes `.bx-*` in `brand.css`). `src/lib/price-list.ts`: live list from Supabase REST or the sample JSON (`fromDb` maps rows).
  `src/lib/quote-text.ts`: WhatsApp / enquiry text.
- My orders (`/account/`): `src/lib/account.ts` (pure: rows → orders, totals, re-order, invoice company from `public_business`),
  `src/lib/account-api.ts` (lazy supabase-js: sign-in by WhatsApp code to `+91…` or by e-mail code/link, `buyer_link` RPC, own orders via RLS),
  `src/scripts/account.ts` (UI: one "Sign in or create account" card when signed out; signed in, tabs My orders (#orders) and
  Profile & address (#profile), Sign out). Header account menu (`Header.astro`, `lib/me.ts`: name cached in localStorage `hp-me`,
  shown only while a Supabase session is saved) greets the buyer and signs out from any page. Checkout order (owner's choice
  11 Nov 2026): 1 sign in → 2 delivery address (saved-address card from the profile, Change opens the form; confirming saves it to
  the customer record, which is the delivery address the order uses) → 3 review → pay. Delivery address is entered in separate fields (`components/AddressFields.astro`,
  `lib/address.ts`: house/building, area/street, landmark, city, pincode, state) and stored joined as the customer's one `address` text;
  `parseAddress` splits it back to refill the forms. Both sign-in forms use `components/SignInFields.astro` + `lib/signin-form.ts`; e-mail buyers give a mobile
  for delivery (`buyer_link` `p_phone`, migration 11). The code goes out on WhatsApp through the `send-otp-whatsapp` hook (Supabase
  Send SMS hook → Meta Cloud API, `admin/supabase/functions`; owner's choice over SMS/DLT: cheapest). `send-sms-msg91` is kept, unused. jsPDF is a site dependency (deduped in astro.config) for the invoice PDF.
- Payments: `netlify/lib/shop.ts` (`createShop`: payOrder, checkoutCustom, verifyPayment, webhook, paymentLink; HMAC checks; amounts from
  box-core, never from the browser) + thin `netlify/functions/*.mts`; browser side `src/lib/pay.ts` (Razorpay checkout.js). SQL in
  `…07_payments.sql` (`web_create_order`, `record_razorpay_payment`, service role only). Setup in README → Online payment.
- Products + cart: `src/lib/products.ts` (rows → Product, live/sample load, browser cart in localStorage `hp-cart`), `src/lib/product-card.ts`
  (tile HTML shared by build and browser), pages `shop` / `products/[slug]` / `checkout`; server `checkoutCart` in `netlify/lib/shop.ts` uses box-core `priceCart`.
- Printing + artwork (`/custom-box/`): Plain / 1 colour / Multicolour (box-core `artwork.ts`: `printColours` prices multicolour at
  `printing.maxColours`). `scripts/artwork-designer.ts`: side tabs (front/right/back/left/top/bottom, box-core `box3d` `BOX_SIDES`,
  `sideSize`) and a canvas of the chosen side where the buyer adds a logo (PNG/JPG/WebP, one picture for the whole box) and texts,
  drags/resizes them; kept in sessionStorage (survives sign-in). Each printed side is rendered to a transparent blob picture and
  `box-svg.ts` wraps it onto that side of the 3D box (`sideOnScreen`, affine + clip); choosing a side turns the box to `SIDE_VIEW`.
  The order preview PNG shows every printed side with its name and size. At checkout the design + logo + preview PNG go to
  `checkout-custom`; `shop.ts` checks them (`cleanArtwork`, `imageFromDataUrl`), uploads to storage `private/<org>/artwork/<uuid>/` and
  passes `p_artwork` to `web_create_order` (orders.artwork). Links use `?p=plain|one|multi` (old `?c=n` still read).
- One order per checkout (25 Dec 2026): `lib/start-order.ts` remembers the unpaid order (localStorage `hp-unpaid`, 24 h; key = request + total). Pressing Pay
  again after closing Razorpay calls `pay-order` with `resume: true` (same advance; 409 already placed, 410 cancelled) instead of making a new order.
  The Razorpay window takes the website's `--brand` colour (`lib/pay.ts`).
- GST per line (25 Dec 2026): `OrderItem.taxPct` (missing = the order's rate), `cartTotals` / `shareByRate` in box-core (delivery shared over the
  rates by value, one order line each), invoice and admin show one GST row per rate. Migration `20261225000014_line_gst.sql` applied to the live project on 26 Dec 2026.
- One page per box (owner's choice "18 with options", 26 Dec 2026): each brown/white x ply version is its own product (own price, stock, GST);
  `packages/box-core/src/product-groups.ts` groups those with the same `spec.kind` + size into one tile and page (`groupProducts`; title = the name before the first
  comma; page `/products/<group slug>/?v=<version slug>`). Products without a kind stay on their own page as before. The page swaps `[data-info]` in place when colour / ply
  changes (`product-page.ts`). Shop has box-type chips (`?kind=`). `spec.colour: 'white'` = white outside; kind `mailer` is drawn without tape, with a tuck-in lid
  (`CartonLook` in the 3 carton3d.ts copies). BF 0 = unknown: BS is not shown. Admin product form: box type, colour, GST, and "Keep" for a board that is not a price-list grade.
- Menu and shop like upack.in, adapted (owner's choice 30 Dec 2026, by voice): Products drop-down ends with "By product" (the 6 `BOX_KINDS` + Tape); category links in the
  menu bar (`barLinks` in `site.ts`, hidden at 1240 px and below). Shop: find by size (`?size=LxWxH` mm, `lib/find-box.ts`), colour filter; product page: bulk price /
  print / change size links and similar boxes.
- Boxes are shown open (owner's choice 30 Dec 2026): tiles (`cartonData` look `open`), product and custom size pages, menu pictures. `lib/box-open.ts` (`boxOpener`): click / Enter on the box or its
  button closes it (tape on) and opens it. An open box is fitted by `CartonStage.ballFit` / `tightFit`; the size lines follow through `fitted()`. A design on the top keeps the custom box closed.
  Mailer = die-cut with rolled side walls, a flap on each lid side and a round-cornered tuck flap (reference: upack.in).
- Product page pictures (owner, 30 Dec 2026): Open | Closed (the same live 3D box) | Flat (`lib/flat-box.ts`: the cut and creased board, to scale). Arrows and small pictures switch them; a drag on the 3D box turns it.
- Home top: `.hc` shows three box-type cards side by side, 2 on tablets, swipe on phones; nothing slides by itself (30 Dec 2026, replaces the one-by-one carousel described above).
  Order: strength, type, then the ready products (`kindSlides`, live 3D pictures) and up to 3 kinds of tape that are switched on.
- Products drop-down: By strength | By type | By product side by side. Product page shows only what is needed to order; technical details open in the "Box specs" popup (`specsHtml`), delivery check is folded.
- Tape (30 Dec 2026; say "Tape", not "Tapes"; no masking tape): `spec.kind = 'tape'` + `spec.tape` (`TapeSpec`: type packing / paper / printed / dispenser), saved with ply 3 (database check) and never
  shown as a ply. Kinds are switched on / off in the admin (Products → Tape on the website → `rules.tapeOff` in `price_rules`, no deploy needed): `isSold` hides them in `catalog()` and the server
  refuses them. A kind without products shows "ask for a price". Drawn pictures: `lib/tape-svg.ts`. Always "48 mm × 65 m", also in inches.
- mm / inch switch (owner's choice 26 Dec 2026): header, inch by default, remembered in localStorage `hp-unit`; `packages/box-core/src/units.ts` (`sizeText`, `nameIn`, `lengthsText`, event `unit-change`).
  Show every size through it. Data, prices and links stay in mm; `spec.inch` = the size as sold in inches (8×6×4), else converted to 1 decimal. The custom size page takes inches or mm.
  Admin too: `admin/src/unit.tsx` (`UnitSwitch` in the sidebar / More / Calculator / App settings → Appearance; `SizeInput` for every length field, `withSide`). New order lines are written in the
  chosen unit; the invoice prints lines as saved. Shared job texts carry inch and mm. The artwork sheet for the factory stays in mm.
- Client's list: 18 boxes / 46 versions, put in the live `products` table on 26 Dec 2026 (the 6 test products are switched off, not deleted). First version: `scripts/client-products.mjs` ->
  `src/data/client-products.json` (shown on localhost instead of the database only with `PUBLIC_PRODUCT_PREVIEW=1` in `.env`); later changes are made in the admin. Packs of 50 and 100 (owner's choice).
- Out of stock (owner's choice 26 Dec 2026): `spec.soldOut` = shown but cannot be ordered (`priceCart` refuses it on site and server; admin Products → "Out of stock"). Stock 0 without it still sells, made to order.
  Marked now: both oil bottle boxes, A3 frame, Dates box, waiting for the client's sizes (oil boxes mm, A3 370 or 381) and the dates / saree name.
- Enquiries: Netlify Forms + `netlify/functions/submission-created.mts` (`netlify/lib/enquiry.ts`) → Supabase `enquiries` → admin Inbox.
- `src/site.ts`: business details from `PUBLIC_*` env vars, nav. `src/styles/brand.css`: brand colours (override hub token variables only) + site components.
- Admin: `admin/` is Honey Packers' own copy of the BoxBook app (copied 9 Nov 2026; BoxBook is now a separate product with
  its own repo and database, deployed later; changes there do not reach this repo unless ported by hand, as the paper stock + App settings were on 10 Nov 2026). React 19 + Vite, own package.json and tests
  (`cd admin && npm test`, `npx tsc -b`). Local dev on one localhost: `npm run dev:all` (scripts/dev-all.mjs) starts the admin's Vite
  server (:5175, base /admin/ in dev) and the site (:4322), whose dev server passes /admin/ through (astro.config.mjs proxy):
  site at http://localhost:4322/, admin at http://localhost:4322/admin/. Netlify Functions (payments) still need `netlify dev`. Built into `dist/admin/` by `scripts/build-admin.sh` (run by `netlify-build.sh`;
  `VITE_SUPABASE_*` default to the site's `PUBLIC_SUPABASE_*`, `VITE_SHOP_URL` to Netlify's `URL`). Served at `/admin/`, noindex.
  Database schema for Honey Packers: `admin/supabase/migrations` (applied to the honeypackerspdkt project). Its notes: `admin/docs`.
  Every list page (Orders, Customers, Products, Saved boxes, Inbox, Staff, Paper stock, Box stock) uses `admin/src/list-page.tsx`
  (owner's choice): ListPage (header + '+ Add' in the header on computers, round + button on phones), StatCards, AlertBox, Toolbar
  (search + Chips + Tiles/List switch remembered per page via useLayout), TileGrid/Tile/AddTile. Tapping an item opens a full page
  (enquiry, staff member, invite and box stock item are pages, not sheets).
  Sign-in only: `admin/src/AdminGate.tsx` shows nothing of the app until a member of the business is signed in (e-mail link/code
  or SMS); non-members see "No access" (owner invites under More → Staff). Migration 10 lets the database hold one business only,
  so after the owner's first set-up nobody else can create one. What a member may change is decided by role (`lib/roles.ts`).
- App name: the admin is called **BoxBook** everywhere users see it (sidebar, home-screen name `BoxBook`, page title, Help, Cloud sync, Drive text), owner's choice 10 Nov 2026. Business wording (company name, honeypackers.in, "Honey Packers database") stays Honey Packers. Backup files / folders keep the `HoneyPackers-*` / `Honey Packers Backups` names so backups already made still list.
- Paper stock + App settings (ported from BoxBook on 10 Nov 2026; BoxBook's own CLAUDE.md describes the screens in detail):
  `admin/src/lib/stock.ts` (pure: paper need per grade from `layerGrams`, side-trim aware reel matching, automatic issue plan, low-stock / short-for-orders alerts),
  screens `Stock.tsx` (tiles | list, by grade | by reel size, add reels, ledger), `OrderPaper.tsx` ("Paper needed" on an order, Issue reels / Return) and `Settings.tsx`
  (**App settings**: Business, Invoice & bank, Pricing, Paper stock, Lists (payment methods), Backup, Appearance; one page per section on a phone, tabs on a computer; Save bar for typed fields;
  owner-only sections are hidden for other roles). It replaces the old Company / Pricing defaults screens. `nav.tsx` has `goBack()` and a swipe-in-from-the-left-edge back gesture.
  Types `Reel`, `StockMove` and the paper-rule settings (`stockWastePct`, `autoIssue`, `stockMin`, `reelWidths`, `payModes`) are in `packages/box-core` (`types.ts`, `company.ts`; `layerGrams` in `calc.ts`).
  **Cloud sync**: tables `reels` and `stock_moves` (migration `20261110000012_paper_stock.sql`, which also adds the five settings columns to `org_settings` and teaches `sync_push` / `sync_pull` the new tables);
  `cloud/mapping.ts` maps them, `roles.ts` has `stock` (Administrator, Sales, Accounts; not Production or Dispatch, because reel rates are costs). Auto-issue runs when an office user confirms or edits an order.
  **Migration 12 is written and tested (rolled-back run on a scratch copy: RLS, sync functions, settings) but NOT yet applied to the live project `gvsjdrsydgbkdxrgmlmb`** (the Supabase connector in Claude Code only reaches
  the older `wungbckyjamjwbxrfkle` project; apply it from the Supabase SQL editor or `supabase db push`). Until then, sync of stock would be refused by the database (the app keeps the changes queued).
- Box maths: `packages/box-core` (`@honeypackers/box-core`, linked `file:./packages/box-core`; the admin links `file:../packages/box-core`).
  Its tests run with the site's `npm test` (vitest.config.ts).
  Supabase project "honeypackerspdkt's Project" (ref `gvsjdrsydgbkdxrgmlmb`, Mumbai, org honeypackerspdkt) holds the migrations 01–09 in `admin/supabase/migrations` (the earlier `wungbckyjamjwbxrfkle` project in Paavai-Embroidery is no longer used).
- Linked deps (`file:`): `../rajesh-hub/packages/{tokens,web-growth}` (admin also ui, print, supabase-kit). Netlify clones rajesh-hub (`scripts/netlify-build.sh`).

- Website colours (owner's choice 25 Dec 2026): the owner picks them in the admin, App settings → **Website colours** (`admin/src/screens/WebsiteColours.tsx`:
  8 pastel + 5 classic sets, or own main / button / tint colours + pastel look, live preview of the real site in a frame). Sets, maths and readability
  (every text pair is darkened to 4.5:1) are in `packages/box-core/src/site-theme.ts`. Saved as `public-media/<org_id>/site/theme.json` (public read,
  owner-only write by the existing storage policies; no migration, no deploy). `Base.astro` puts the styles in `<style id="site-theme">`: built in at
  build time (`lib/site-theme.ts`), then the copy remembered in localStorage `hp-theme`, then `scripts/site-theme.ts` fetches the latest.
  No saved file = the original colours in `brand.css`. Theme-able parts use `--cta`, `--tint-1/2`, `--bar`, `--block`, `--badge-bg` with the brand colour as fallback.
- Misspelt e-mail at sign-in (25 Dec 2026): `suggestEmail` in `packages/box-core/src/email-typo.ts` spots "gamil.com" and similar; `lib/signin-form.ts`
  (My account, checkout) and the admin's `SignIn` ask "Did you mean …@gmail.com?" before any code is sent. Pressing the button again uses the address as typed.

## Rules
- Prices only through box-core (`priceCustomBox` etc.); never re-implement box maths here.
- No hard-coded brand colours outside `brand.css` token overrides. Font: Manrope everywhere (owner's choice, matches the
  cinematic preview), set by `--font-body` / `--font-head` in `brand.css`; Mukta Malar stays loaded only as the Tamil fallback.
- Colours come from the logo: white ground, rust-brown `--brand` #8a3404 (lettering, buttons, small text), orange `--orange` #f98104
  (highlights only; `--orange-ink` for large orange text, never small text: contrast). Drawn boxes (`.box3d`) stay cardboard-coloured.
- The following carton, background words and chapter slide-ins below the hero are in `scripts/home.ts` `motion()`, ported from the
  owner's preview (`git show e4b5979:public/honey-packers-preview.html`). Grids slide in as one piece (`chap-item` on the grid, not the cards).
- No made-up business facts (years, certifications, clients, address). Business details come from env / Company profile.
- Checks before pushing: `npm test`, `npm run check`, `npm run build`; drive `/custom-box/` in Playwright for UI changes.
