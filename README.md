# Scalenow Bd — Dashboard Frontend (redesign copy)

This is the EXACT dashboard frontend of Scalenow Bd (admin dashboard + seller
dashboard, every page), copied file for file from the main project at commit
0e5df77 (verified 2026-12-18: 0e5df77 changed only 8 backend/lang/test files;
frontend is byte-identical to 923e2a6 except the excluded landing), with the Laravel backend removed. The public landing page is NOT
here — it is already finished and must not be touched.

Purpose: redesign the UI in Google AI Studio, then drop the redesigned
`resources/js` and `resources/css` straight back into the main Laravel +
Inertia project. The backend is finished and will not change.

## Hard rules for the redesign (breaking any of these breaks the real app)

1. Do NOT rename anything: files, components, props, variables, form field
   names, route URLs, HTTP methods, CSS class hooks used by logic, i18n keys.
   Same names, same shapes. `docs/frontend-contract.md` is the source of truth.
2. Do NOT drop any page, field, button, column, filter, modal or action.
   Every single thing that exists now must exist after the redesign.
3. Do NOT invent backend features, endpoints, numbers, reviews or logos.
   Money, points, stock and permissions come from the server; the UI only
   shows them. Points are never refunded. Zero balance = view-only.
   Revenue is Delivered only. Success rate is per seller, per connected
   courier only.
4. Keep Inertia patterns exactly: `usePage().props`, `useForm`, `router.*`,
   `Link`, `Head` from `@inertiajs/react`. Do not replace them with fetch,
   React Router, Redux or local state stores.
5. Brand is exactly "Scalenow Bd". Main accent #411550. No emojis anywhere;
   proper SVG (Lucide-style) icons only. Bangla + English, existing i18n
   (`resources/js/lib/i18n.js`, `t(...)`) stays.
6. Sellers are non-technical people running large businesses: the UI must be
   as easy as possible, mobile first-class, fast on cheap phones.
7. One module at a time, stop after each step for the owner to see it.
   Update this same project; never start a new one.

## What is what

- `resources/js/` — exact app code: `Pages/` (every admin + seller page),
  `Layouts/`, `Components/`, `lib/`, `app.jsx` (real Inertia entry).
- `resources/css/` — exact styles.
- `package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`,
  `jsconfig.json` — exact configs from the main project. `@/` = `resources/js/`.
- `docs/frontend-contract.md` — every page: props and shapes, form fields,
  routes, methods, permission checks, shared props.
- `preview-data/` — fake sample data matching those shapes (no real seller
  data). Use it to render pages without a backend.
- `preview/`, `index.html`, `vite.preview.config.js` — PREVIEW ONLY harness
  that mocks `@inertiajs/react` so pages run in plain Vite / AI Studio.
  These do not exist in the main project and are deleted on the way back.
  Never change page code to fit the mock.

## Running the preview

    npm install
    npx vite --config vite.preview.config.js

Pick a page from the list; it renders with `preview-data/` sample props.
Form submits and router calls only log to the console in preview.

## Going back into the main project

Copy `resources/js` + `resources/css` (and config changes, if any were agreed)
over the main project, delete nothing else, build with the real
`vite.config.js`, then test every module against the real backend.

## Scope correction (owner, 2026-12-17)

The seller Dashboard page (`resources/js/Pages/Dashboard.jsx`) has ALREADY
been refactored in AI Studio. It is OUT of redesign scope here: do not
redesign it, do not change it. It stays in the copy only so the shared shell
(sidebar/header/layout) and other pages run, and so its design can be used as
the reference standard. The ADMIN panel dashboard (`Pages/Platform/*`) MUST
be redesigned, plus every single other seller and admin page.

## Verification 2026-12-18

See `docs/page-function-checklist.md`: 112 rendered pages (exact match with
backend Inertia::render list minus Landing/Pricing/PrivacyPolicy), 397
route/action references, 316 form fields, 709 buttons. No page and no
function may be missing after redesign. If AI Studio genuinely improves
something, keep the improvement and note it; never lose a function for it.
