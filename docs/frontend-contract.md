# Scalenow Bd — Dashboard Frontend Contract

Every admin (Platform) and seller dashboard page, plus Auth: the exact
Inertia component name, file, route(s), permission checks, props and their
shapes, and every form field / submit call in the page. **Nothing here may
be renamed.** The Laravel backend is finished; a redesign keeps these names
and shapes exactly. Public Landing / Pricing / PrivacyPolicy are excluded
on purpose (finished, do not touch).

## How this was extracted (read this before trusting a shape)

Script-assisted, then spot-verified by hand against the code
(`tools/extract_contract.py`, re-runnable). Sources, all from the actual app:

1. `routes/web.php` + `routes/auth.php` — URI, HTTP method, route name,
   group + per-route middleware, `where*` constraints.
2. `app/Support/RouteRegistry.php` — the permission declaration for every
   named route (context / module key / tick / flags), enforced by
   `PermissionGate`.
3. Every `Inertia::render(...)` call site in `app/Http/**` and the route
   files — that list is what defines "a page" here. Literal prop arrays are
   read key by key with their PHP expression; `$props` variables built in the
   method, `$this->common() + [...]` merges, and uniquely-defined service
   methods returning an array are resolved too (the page section says so).
4. The page JSX itself — destructured props and defaults, every member
   access (`order.customer.phone`), `.map`/`.filter` row variables scoped to
   their callback, simple aliases (`const x = props.y`, `useState(props.y)`,
   destructuring), plus `useForm`, `router.*`, form `.post/.put/.patch/
   .delete`, `fetch`, `axios` and mutating `<Link method=...>` calls in the
   page file **and its page-local partial imports** under
   `resources/js/Pages/` (each call names its file and line).
5. `app/Http/Middleware/HandleInertiaRequests.php` for shared props,
   `bootstrap/app.php` for the global middleware stack.

Spot-verified by hand after generation: Auth/Login, Dashboard, Orders/Index,
Settings/Index, Platform/CallCenter/Overview, Finance/Dashboard,
Module/Placeholder, CallCenter/Inactive (see the verification note at the
end of this file).

### Known gaps — honest list

- **Shapes are a union of what the server sends by name and what the JSX
  reads by name.** A field the server sends but no code reads by name (e.g.
  spread into a child component, printed with `Object.entries`, or an
  Eloquent model column never touched in JSX) can be missing. Eloquent model
  props serialize the whole row plus loaded relations; only the fields read
  in JSX (or named in the controller expression) are listed. Never delete a
  field from the UI just because it is absent here — check the page code.
- **Types marked `scalar` are not proven.** `string/number/bool` is only
  written when PHP casts, JSX defaults, or JS methods (`.toFixed()`,
  `.trim()`) prove it. Money from Laravel may arrive as a number or a numeric
  string depending on the column cast; the existing page code already copes —
  keep its formatting calls.
- Props built deep inside a service that could not be resolved statically are
  named as such in the page section; their prop names then come from the JSX
  destructuring only.
- Dynamic keys (`row[key]`, `counts[status]`) are recorded as a collection
  row, not as the real key names. Status-keyed maps are the common case:
  order statuses are Pending, Processing, Shipped, Delivered, Returned,
  Cancelled, Incomplete, Pending Return, Pending Cancel, Lost, Archived.
- Shared components under `resources/js/Components/` and
  `resources/js/Layouts/` (app shell, call panel, courier modal, dial pad…)
  make their own `fetch`/`router` calls; those are **not** repeated per page
  here. They are part of the frontend copy and must keep their endpoints too.
- Server-side validation rules are not extracted. Form field names are the
  contract; required/nullable rules live in the controllers.
- Query-string filters are visible in the `router.get` / `visit` calls and in
  `filters` props, but a filter the controller reads and the JSX never sends
  by name will not appear.
- Conditional props: some controllers send a key only in one state (platform
  vs shop, setup complete vs not). Defaults in the JSX destructuring
  (`= null`, `= []`, `= false`) are shown — keep them.

### Source revision note

Generated from the working tree at `~/workspace/skaleupbd-landing`. At
generation time that checkout's HEAD was `8cd2113` ("Woo badge, order
delete, delivered auto-archive") with uncommitted landing-page changes
(`routes/web.php` differed only in the landing route, which is excluded
here); commit `923e2a6` was not present in that repository. If `923e2a6`
changed dashboard code after `8cd2113`, re-run `tools/extract_contract.py`
against it and diff.

## Redesign scope

- **OUT of redesign scope: the seller `Dashboard` page**
  (`resources/js/Pages/Dashboard.jsx`, `GET /dashboard` for a shop user). It
  was already refactored in AI Studio. Do not redesign it, do not restyle
  its cards, do not move its sections. Its props are documented in its page
  section only so the shared shell (sidebar, topbar, notifications, points
  chip, view-as banner) can be built to fit it — the shell itself IS in
  scope and must work around that page unchanged.
- **IN scope, and important: the admin Platform dashboard**
  (`Platform/Dashboard`, `GET /dashboard` and `GET /admin` for a platform
  admin) and every other Platform page. The same `/dashboard` route renders
  `Platform/Dashboard` for a platform admin and `Dashboard` for a shop
  user — that branch is server-side, so redesigning the platform one cannot
  break the seller one as long as component names stay exact.
- **IN scope: every other page in this contract** — all seller modules,
  all Platform admin pages, Call Center both sides, Settings, Storefront,
  Profile, Account status, and Auth.
- OUT: public Landing, Pricing, PrivacyPolicy (finished, not in this copy).

## Global contract

### Entry and page resolution

`resources/js/app.jsx`: `createInertiaApp`, page name resolves to
`./Pages/${name}.jsx` via `import.meta.glob('./Pages/**/*.jsx')`, every page
wrapped in `withI18n` (`resources/js/lib/withI18n`), title
`` `${title} - Scalenow Bd` ``, progress colour `#411550`. So the Inertia
component name IS the file path under `Pages/` without `.jsx` — renaming a
file breaks the server render.

### Global middleware (every web request, `bootstrap/app.php`)

In order, appended to the `web` group: `ForceHttps`,
`ResolveStorefrontHost`, `SetLocale`, `HandleInertiaRequests`,
`PermissionGate`, `ViewAsReadOnly`, `CheckInGate`, `TokenGate`,
`SellerApprovalGate`, `StoreSetupGate`,
`AddLinkHeadersForPreloadedAssets`. Sessions are password-hash validated
(`authenticateSessions`). CSRF is on except `api/external/*`,
`api/webhooks/*`, `api/pbx/*`. Aliases: `totp` = EnsureTotpVerified,
`api.key`, `pbx.secret`, `callcenter.gate` = CallCenterSetupGate.

What that means for the UI, in plain words:

- **PermissionGate** — default-deny by route name from RouteRegistry. A
  denied page is a real 403, not a redirect. Deactivated staff get 403 on
  every shop page.
- **TokenGate** — zero points balance is a hard view-only block on our
  surfaces until top-up. Points are deducted when a unique order enters the
  database and are never given back. An order on the seller's own
  WooCommerce site is never blocked.
- **SellerApprovalGate** — a pending/rejected shop lands on its account
  status page. Seller approval is the platform owner's job only.
- **StoreSetupGate** — until store setup is complete the sidebar shows every
  menu locked and every other route redirects to `/storefront/setup`.
- **CheckInGate / ViewAsReadOnly** — staff check-in, and admin
  view-as-seller session hygiene (the banner comes from the `viewAs` prop).

### Permission system (RouteRegistry)

Each named route declares `[context, module key|null, tick|null, flags?]`:

- context `public` (no sign-in), `account` (any signed-in user),
  `platform` (platform admins only), `shop` (a business user; module key +
  tick checked against their role ticks; business-less non-platform users
  are denied).
- ticks: `view`, `edit`, `delete`, `export` — four independent ticks per
  module (`app/Support/RolePermissions.php`).
- flags: `ownerOnly` (shop owner-level users only — Staff & Roles, Super
  Edit, integration keys…), `selfService` (any staff member, whatever their
  ticks — own attendance/leave).
- Owner-only module keys `billing` and `settings` are satisfied only by
  owner-level users and platform admins, never by a staff role.
- Module keys (`app/Support/Permissions.php` `ALL`): dashboard, orders,
  delivery, inventory, messages, purchase, callcenter, tasks, workinbox,
  ads, marketing, customers, hrm, finance, reports, settings, billing,
  storefront.

The sidebar, Quick Search and topbar actions are built server-side from the
same registry and already filtered — the shell renders the `nav` prop
exactly and never invents menu entries.

### Shared props (every Inertia response — `HandleInertiaRequests::share`)

Exact keys. `preview-data/shared.json` carries a populated seller version
and `preview-data/shared-platform.json` the platform-admin version.

```
errors: {}                       // Inertia parent share: validation errors by field
auth: {
  user: <full Eloquent User row, or null for guests>
        // id, name, email, email_verified_at, locale, totp_confirmed_at,
        // business_id, is_platform_admin (bool), is_owner (bool),
        // finance_access, role, role_id, permissions (array|null),
        // monthly_salary (decimal:2), staff_active (bool),
        // created_at, updated_at
        // HIDDEN, never sent: password, remember_token, totp_secret
  context: 'platform' | 'shop'   // platform = admin NOT viewing a shop
  business: {id, name, public_id} | null   // viewed shop in view-as, else own shop
  permissions: [module keys]     // effectivePermissions(); owner/admin = all 18
  permission_ticks: { <module>: {view: bool, edit: bool, delete: bool, export: bool} }
  payroll_enabled: bool
}
nav: {                           // null when signed out
  sections: [ { sec: string|null, items: [
      { label, icon, href, key?, settings?: true, locked?: true,
        children?: [ {label, href, badgeKey?, badgeTitle?} | "plain string" | {note} ] } ] } ],
  topbar: { new_order: bool, order_list: bool, send_message: bool }
}                                // locked variant: every item locked:true, children:[],
                                 // a 'Store Setup' section unshifted on top, topbar all false
storeSetup: { complete: bool } | null
pointsBalance: number | null     // sellers only; null for platform admins (incl. view-as)
sfMenu: { hasStore: bool, mode: 'hosted'|'connect', suspended: bool, hasPaid: bool,
          menu: ['overview'|'pages'|'settings'|'connect'], subdomain: string|null } | null
viewAs: { business_id, shop_name, owner_name, started_at, expires_at, seconds_left } | null
locale: 'en' | 'bn'
translations: { <english key>: <translated string> }   // whole lang/{locale}.json
translations_version: md5 string | null
notifications: { items: [ {id, kind, title, body, link, read: bool, time: "2 hours ago"} ],  // latest 8
                 unread: number }
sidebarCounts: { orders_list, delivery_ready, notifications_unread, messages_inbox,
                 purchases_toreceive, work_control, callcenter_pending_payments,
                 callcenter_new_leads, sellers_pending, callcenter_missed } | null  // all ints
tokenGate: { balance: number, blocked: bool, low: bool, pending: bool } | null
flash: { success: string|null, error: string|null,
         booking_done: <courier booking confirmation payload> | null }
```

`booking_done` is set after a successful courier booking so the layout can
show a confirmation that stays until closed, with the tracking number and
print buttons — do not turn it into a 4-second toast.

### Conventions the redesign must keep

- Brand is exactly "Scalenow Bd". Accent `#411550`. No emojis; proper SVG
  icons. Bangla + English through the existing `t(...)` i18n — translation
  keys are the English strings, so changing a label's wording orphans its
  Bangla translation.
- Money, points, stock, success rate and permissions come from the server.
  The UI only shows them; it never recomputes a balance. Revenue is
  Delivered only. Courier success rate is per seller, per connected courier
  only. Points are never refunded.
- Named routes are also available in JS as `route('name')` (Ziggy,
  `@routes` in `app.blade.php`) — some pages use it, most use literal URLs. Both are shown exactly
  as written in the call tables below.


## Page index (112 pages)

| Inertia component | Route(s) | Context / permission |
|---|---|---|
| `Account/Status` | `GET /account/status` (account.status) | account · view |
| `Ads/Dashboard` | `GET /ads` (ads.index) | shop · ads · view |
| `Ads/Meta` | `GET /ads/meta` (ads.meta) | shop · ads · view |
| `Ads/Platform` | `GET /ads/tiktok` (ads.tiktok)<br>`GET /ads/google` (ads.google) | shop · ads · view |
| `Ads/Profit` | `GET /ads/ad-profit` (ads.profit) | shop · ads · view |
| `Ads/RecordSpend` | `GET /ads/record-spend` (ads.record) | shop · ads · view |
| `Auth/ConfirmPassword` | `GET /confirm-password` (password.confirm) | account · view |
| `Auth/ForgotPassword` | `GET /forgot-password` (password.request) | public |
| `Auth/Login` | `GET /admin/login` (login) | public |
| `Auth/Register` | `GET /register` (register) | public |
| `Auth/ResetPassword` | `GET /reset-password/{token}` (password.reset) | public |
| `Auth/TotpChallenge` | `GET /totp/challenge` (totp.challenge) | account · view |
| `Auth/TotpSetup` | `GET /totp/setup` (totp.setup) | account · view |
| `Auth/VerifyEmail` | `GET /verify-email` (verification.notice) | account · view |
| `Auth/VerifyRegistration` | `GET /register/verify` (registration.verify) | account · view |
| `Billing/Index` | `GET /billing` (billing) | shop · billing · view |
| `Billing/PaySimulation` | `GET /billing/pay/{claim}` (billing.pay) | shop · billing · view |
| `CallCenter/Dashboard` | `GET /call-center/dashboard` (callcenter.dashboard) | shop · callcenter · view |
| `CallCenter/History` | `GET /call-center/history` (callcenter.history) | shop · callcenter · view |
| `CallCenter/Inactive` | `GET /call-center/dashboard` (callcenter.dashboard)<br>`GET /call-center/orders` (callcenter.orders)<br>`GET /call-center/missed` (callcenter.missed)<br>`GET /call-center/history` (callcenter.history)<br>… +5 more | shop · callcenter · view |
| `CallCenter/Missed` | `GET /call-center/missed` (callcenter.missed) | shop · callcenter · view |
| `CallCenter/Orders` | `GET /call-center/orders` (callcenter.orders) | shop · callcenter · view |
| `CallCenter/Report` | `GET /call-center/report` (callcenter.report) | shop · callcenter · view |
| `CallCenter/Setup` | `GET /call-center/setup` (callcenter.setup) | shop · callcenter · view |
| `Customers/Index` | `GET /customers` (customers.index) | shop · customers · view |
| `Customers/Show` | `GET /customers/{customer}` (customers.show) | shop · customers · view |
| `Customers/Upload` | `GET /customers/upload` (customers.upload) | shop · customers · view |
| `Dashboard` | `GET /dashboard` (dashboard) | shop · dashboard · view |
| `Delivery/InvoiceUpload` | `GET /delivery/invoice` (delivery.invoice) | shop · delivery · view |
| `Delivery/Ledger` | `GET /delivery/ledger` (delivery.ledger) | shop · delivery · view |
| `Delivery/Parcels` | `GET /delivery/parcels` (delivery.parcels) | shop · delivery · view |
| `Delivery/ReadyToShip` | `GET /delivery/ready` (delivery.ready) | shop · delivery · view |
| `Delivery/Scan` | `GET /delivery/scan` (delivery.scan) | shop · delivery · view |
| `Finance/Accounts` | `GET /finance/accounts` (finance.accounts) | shop · finance · view |
| `Finance/CashFlow` | `GET /finance/cash-flow` (finance.cashflow) | shop · finance · view |
| `Finance/Dashboard` | `GET /finance` (finance.dashboard) | shop · finance · view |
| `Finance/IncomeExpense` | `GET /finance/income-expense` (finance.ie) | shop · finance · view |
| `Hrm/Attendance` | `GET /hrm/attendance` (hrm.attendance) | shop · hrm · view · selfService |
| `Hrm/Dashboard` | `GET /hrm` (hrm.dashboard) | shop · hrm · view |
| `Hrm/Departments` | `GET /hrm/departments` (hrm.departments) | shop · hrm · view |
| `Hrm/Payroll` | `GET /hrm/payroll` (hrm.payroll) | shop · hrm · view |
| `Hrm/Settings` | `GET /hrm/settings` (hrm.settings) | shop · hrm · view |
| `Inventory/AddProduct` | `GET /inventory/products/create` (inventory.products.create) | shop · inventory · view |
| `Inventory/Branches` | `GET /inventory/branches` (inventory.branches) | shop · inventory · view |
| `Inventory/Dashboard` | `GET /inventory/dashboard` (inventory.dashboard) | shop · inventory · view |
| `Inventory/Ledger` | `GET /inventory/ledger` (inventory.ledger) | shop · inventory · view |
| `Inventory/Products` | `GET /inventory/products` (inventory.products) | shop · inventory · view |
| `Inventory/Warranty` | `GET /inventory/warranty` (inventory.warranty) | shop · inventory · view |
| `Marketing/Automation` | `GET /marketing` (marketing.automation) | shop · marketing · view |
| `Marketing/Growth` | `GET /marketing/growth` (marketing.growth) | shop · marketing · view |
| `Marketing/Report` | `GET /marketing/report` (marketing.report) | shop · marketing · view |
| `Marketing/Sms` | `GET /marketing/sms` (marketing.sms) | shop · marketing · view |
| `Messages/AiActivity` | `GET /messages/activity` (messages.activity) | shop · messages · view |
| `Messages/Comments` | `GET /messages/comments` (messages.comments) | shop · messages · view |
| `Messages/Inbox` | `GET /messages/inbox` (messages.inbox) | shop · messages · view |
| `Module/Placeholder` | `GET /module/{slug}` (module) | account · view |
| `Orders/AutoCall` | `GET /orders/autocall` (orders.autocall) | shop · callcenter · view |
| `Orders/AutoPick` | `GET /orders/autopick` (orders.autopick) | shop · orders · view |
| `Orders/BlockList` | `GET /orders/block-list` (orders.blocklist) | shop · orders · view |
| `Orders/Create` | `GET /orders/create` (orders.create) | shop · orders · edit |
| `Orders/Dashboard` | `GET /orders/dashboard` (orders.dashboard) | shop · orders · view |
| `Orders/Index` | `GET /orders` (orders.index) | shop · orders · view |
| `Orders/Invoice` | `GET /orders/{order}/invoice` (orders.invoice) | shop · orders · view |
| `Orders/PackingSlip` | `GET /orders/{order}/packing-slip` (orders.packingSlip) | shop · orders · view |
| `Orders/PosIndex` | `GET /orders/pos` (orders.pos) | shop · orders · view |
| `Orders/Preorders` | `GET /orders/preorders` (orders.preorders) | shop · orders · view |
| `Orders/Show` | `GET /orders/{order}` (orders.show) | shop · orders · view |
| `Orders/SuperEdit` | `GET /orders/super-edit` (orders.superedit) | shop · orders · edit · ownerOnly |
| `Platform/AuditLog` | `GET /admin/audit-log` (platform.auditLog) | platform · view |
| `Platform/CallCenter/Approvals` | `GET /admin/call-center/approvals` (platform.callCenter.approvals) | platform · view |
| `Platform/CallCenter/Audit` | `GET /admin/call-center/activity-log` (platform.callCenter.audit) | platform · view |
| `Platform/CallCenter/Leads` | `GET /admin/call-center/contact-leads` (platform.callCenter.leads) | platform · view |
| `Platform/CallCenter/Numbers` | `GET /admin/call-center/number-stock` (platform.callCenter.numbers) | platform · view |
| `Platform/CallCenter/Overview` | `GET /admin/call-center` (platform.callCenter.overview) | platform · view |
| `Platform/CallCenter/Pricing` | `GET /admin/call-center/packages-pricing` (platform.callCenter.pricing) | platform · view |
| `Platform/CallCenter/Sellers` | `GET /admin/call-center/sellers` (platform.callCenter.sellers) | platform · view |
| `Platform/CallCenter/Usage` | `GET /admin/call-center/usage-reports` (platform.callCenter.usage) | platform · view |
| `Platform/Claims` | `GET /admin/claims` (platform.claims) | platform · view |
| `Platform/Dashboard` | `GET /dashboard` (dashboard)<br>`GET /admin` (platform.dashboard) | shop · dashboard · view; platform · view |
| `Platform/SellerDetail` | `GET /admin/sellers/{business}` (platform.seller) | platform · view |
| `Platform/Sellers` | `GET /admin/sellers` (platform.sellers) | platform · view |
| `Platform/Storefronts` | `GET /admin/storefronts` (platform.storefronts) | platform · view |
| `Pos/Index` | `GET /pos` (pos.index) | shop · orders · view |
| `Profile/Edit` | `GET /profile` (profile.edit) | account · view |
| `Purchase/Create` | `GET /purchases/create` (purchases.create) | shop · purchase · view |
| `Purchase/Dashboard` | `GET /purchase` (purchase.dashboard) | shop · purchase · view |
| `Purchase/Index` | `GET /purchases` (purchases.index) | shop · purchase · view |
| `Purchase/QuickStock` | `GET /purchases/quick` (purchases.quick) | shop · purchase · view |
| `Purchase/Receive` | `GET /purchases/{purchase}/receive` (purchases.receive) | shop · purchase · view |
| `Purchase/Show` | `GET /purchases/{purchase}` (purchases.show) | shop · purchase · view |
| `Purchase/Suppliers` | `GET /suppliers` (suppliers.index) | shop · purchase · view |
| `Purchase/Voucher` | `GET /purchases/{purchase}/voucher` (purchases.voucher) | shop · purchase · view |
| `Reports/Call` | `GET /reports/call` (reports.call) | shop · reports · view |
| `Reports/Courier` | `GET /reports/courier` (reports.courier) | shop · reports · view |
| `Reports/Customer` | `GET /reports/customer` (reports.customer) | shop · reports · view |
| `Reports/Employee` | `GET /reports/employee` (reports.employee) | shop · reports · view |
| `Reports/Limits` | `GET /reports/limits` (reports.limits) | shop · reports · view |
| `Reports/Order` | `GET /reports/order` (reports.order) | shop · reports · view |
| `Reports/Pl` | `GET /reports` (reports.pl) | shop · reports · view |
| `Reports/Product` | `GET /reports/product` (reports.product) | shop · reports · view |
| `Settings/Index` | `GET /settings` (settings) | shop · settings · view |
| `Storefront/Connect` | `GET /storefront/connect` (storefront.connect) | shop · settings · view |
| `Storefront/Editor` | `GET /storefront/pages/{page}/edit` (storefront.pages.edit) | shop · storefront · view |
| `Storefront/Overview` | `GET /storefront` (storefront.overview) | shop · storefront · view |
| `Storefront/Pages` | `GET /storefront/pages` (storefront.pages) | shop · storefront · view |
| `Storefront/Published` | `GET /storefront/published` (storefront.published) | shop · storefront · view |
| `Storefront/Settings` | `GET /storefront/settings` (storefront.settings) | shop · storefront · view |
| `Storefront/Setup` | `GET /storefront/setup` (storefront.setup) | shop · storefront · view |
| `Storefront/Wizard` | `GET /storefront/wizard` (storefront.wizard) | shop · storefront · view |
| `WorkInbox/Control` | `GET /work-inbox/control` (workinbox.control) | shop · workinbox · view |
| `WorkInbox/MyWork` | `GET /work-inbox/my` (workinbox.my) | shop · workinbox · view |
| `WorkInbox/Settings` | `GET /work-inbox/settings` (workinbox.settings) | shop · workinbox · view |


## Account

### `Account/Status`

- File: `resources/js/Pages/Account/Status.jsx` · default export `Status`
- Rendered by: `AccountStatusController@index` — `app/Http/Controllers/AccountStatusController.php:27` · props expression: `[ 'status' => $status, 'note' => $biz?->status_note, 'shopName' => $biz?->name, ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/account/status` | `account.status` | ['auth', 'verified', 'totp'] | account · view |

**Props**

- `status` (server; JSX) — PHP: `$status`
- `note` (server; JSX) — PHP: `$biz?->status_note`
- `shopName` (server; JSX) — PHP: `$biz?->name`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/logout'` | `logout` | — | `Account/Status.jsx:41` |


## Ads

### `Ads/Dashboard`

- File: `resources/js/Pages/Ads/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `MetaAdsController@index` — `app/Http/Controllers/MetaAdsController.php:16` · props expression: `['ads' => $this->ads->summary($this->biz($r), $this->days($r))]`
- Page-local partials included in the call tables: `resources/js/Pages/Ads/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/ads` | `ads.index` | ['auth', 'verified', 'totp'] | shop · ads · view |

**Props**

- `ads` (server; JSX) — PHP: `$this->ads->summary($this->biz($r), $this->days($r))`

```
ads: {
  days: scalar (string/number/bool/null — see PHP expression)
  meta: {
    ad_account_id: string
    connected: string
    name: string
    currency: string
    billed_to: string
    usd_rate: number
    active: bool
    last_sync: scalar (string/number/bool/null — see PHP expression)
    insights: scalar (string/number/bool/null — see PHP expression)
  }
  tiktok: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  google: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  campaigns: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
    objective: scalar (string/number/bool/null — see PHP expression)
    daily_budget: number
    spend: number
    impressions: number
    clicks: number
  }
  spend: number
  meta_spend: number
  meta_spend_raw: number
  tiktok_spend: scalar (string/number/bool/null — see PHP expression)
  google_spend: scalar (string/number/bool/null — see PHP expression)
  recorded_spend: number
  revenue: number
  roas: number
  profit: number
  cogs: number
  delivery: number
  orders: number
  impressions: number
  clicks: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/ads/sync-all'` | `ads.syncAll` | — | `Ads/Dashboard.jsx:19` |
| `router.post` | POST | `'/ads/options'` | `ads.options` | `usd_rate`, `active` | `Ads/Dashboard.jsx:29` |
| `router.post` | POST | `'/ads/sync-all'` | `ads.syncAll` | — | `Ads/Dashboard.jsx:83` |

### `Ads/Meta`

- File: `resources/js/Pages/Ads/Meta.jsx` · default export `Meta`
- Rendered by: `MetaAdsController@meta` — `app/Http/Controllers/MetaAdsController.php:20` · props expression: `['ads' => $this->ads->summary($biz, $this->days($r))]`
- Page-local partials included in the call tables: `resources/js/Pages/Ads/shared.jsx`, `resources/js/Pages/Ads/ConnectHelp.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/ads/meta` | `ads.meta` | ['auth', 'verified', 'totp'] | shop · ads · view |

**Props**

- `ads` (server; JSX) — PHP: `$this->ads->summary($biz, $this->days($r))`

```
ads: {
  days: scalar (string/number/bool/null — see PHP expression)
  meta: {
    ad_account_id: string
    connected: string
    name: string
    currency: string
    billed_to: string
    usd_rate: number
    active: bool
    last_sync: scalar (string/number/bool/null — see PHP expression)
    insights: scalar (string/number/bool/null — see PHP expression)
  }
  tiktok: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  google: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  campaigns: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
    objective: scalar (string/number/bool/null — see PHP expression)
    daily_budget: number
    spend: number
    impressions: number
    clicks: number
  }
  spend: number
  meta_spend: number
  meta_spend_raw: number
  tiktok_spend: scalar (string/number/bool/null — see PHP expression)
  google_spend: scalar (string/number/bool/null — see PHP expression)
  recorded_spend: number
  revenue: number
  roas: number
  profit: number
  cogs: number
  delivery: number
  orders: number
  impressions: number
  clicks: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Ads/Meta.jsx:9` — `ad_account_id`, `token`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/ads/sync'` | `ads.sync` | — | `Ads/Meta.jsx:19` |
| `router.post` | POST | `'/ads/options'` | `ads.options` | `usd_rate`, `billed_to`, `active` | `Ads/Meta.jsx:43` |
| `router.post` | POST | `'/ads/test-connection'` | `ads.testConnection` | — | `Ads/Meta.jsx:44` |
| `router.post` | POST | `'/ads/disconnect'` | `ads.disconnect` | — | `Ads/Meta.jsx:46` |
| `form.post` | POST | `'/ads/connect'` | `ads.connect` | `preserveScroll` | `Ads/Meta.jsx:56` |
| `router.post` | POST | `'/ads/sync'` | `ads.sync` | — | `Ads/Meta.jsx:81` |

### `Ads/Platform`

- File: `resources/js/Pages/Ads/Platform.jsx` · default export `Platform`
- Rendered by: `MetaAdsController@platform` — `app/Http/Controllers/MetaAdsController.php:35` · props expression: `[ 'platform' => $platform, 'config' => $this->ads->platformConfig($this->biz($r), $platform), 'ads' => $this->ads->summary($this->biz($r), $this->days($r)), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Ads/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/ads/tiktok` | `ads.tiktok` | ['auth', 'verified', 'totp'] | shop · ads · view |
| GET | `/ads/google` | `ads.google` | ['auth', 'verified', 'totp'] | shop · ads · view |

_route closure calls MetaAdsController@platform() directly._

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless(in_array($platform, ['tiktok', 'google'], true), 404);`

**Props**

- `platform` (server; JSX) — PHP: `$platform`
- `config` (server; JSX) — PHP: `$this->ads->platformConfig($this->biz($r), $platform)`

```
config: {
  platform: scalar (string/number/bool/null — see PHP expression)
  advertiser_id: string
  connected: string
  name: string
}
```
- `ads` (server; JSX) — PHP: `$this->ads->summary($this->biz($r), $this->days($r))`

```
ads: {
  days: scalar (string/number/bool/null — see PHP expression)
  meta: {
    ad_account_id: string
    connected: string
    name: string
    currency: string
    billed_to: string
    usd_rate: number
    active: bool
    last_sync: scalar (string/number/bool/null — see PHP expression)
    insights: scalar (string/number/bool/null — see PHP expression)
  }
  tiktok: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  google: {
    platform: scalar (string/number/bool/null — see PHP expression)
    advertiser_id: string
    connected: string
    name: string
  }
  campaigns: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
    objective: scalar (string/number/bool/null — see PHP expression)
    daily_budget: number
    spend: number
    impressions: number
    clicks: number
  }
  spend: number
  meta_spend: number
  meta_spend_raw: number
  tiktok_spend: scalar (string/number/bool/null — see PHP expression)
  google_spend: scalar (string/number/bool/null — see PHP expression)
  recorded_spend: number
  revenue: number
  roas: number
  profit: number
  cogs: number
  delivery: number
  orders: number
  impressions: number
  clicks: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Ads/Platform.jsx:14` — `advertiser_id`, `token`, `name`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | ``/ads/platform/${platform}/connect`` | `ads.platform.connect` | `preserveScroll` | `Ads/Platform.jsx:32` |
| `router.post` | POST | ``/ads/platform/${platform}/disconnect`` | `ads.platform.disconnect` | — | `Ads/Platform.jsx:42` |

### `Ads/Profit`

- File: `resources/js/Pages/Ads/Profit.jsx` · default export `Profit`
- Rendered by: `MetaAdsController@profit` — `app/Http/Controllers/MetaAdsController.php:31` · props expression: `['data' => $this->ads->profitByDay($this->biz($r), $this->days($r))]`
- Page-local partials included in the call tables: `resources/js/Pages/Ads/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/ads/ad-profit` | `ads.profit` | ['auth', 'verified', 'totp'] | shop · ads · view |

**Props**

- `data` (server; JSX) — PHP: `$this->ads->profitByDay($this->biz($r), $this->days($r))`

```
data: {
  date: scalar (string/number/bool/null — see PHP expression)
  orders: number
  revenue: number
  cogs: number
  delivery: number
  spend: number
  profit: number
  roas: number
  summary: {
    revenue: scalar (string/number/bool/null — see PHP expression)
    orders: scalar (string/number/bool/null — see PHP expression)
    cogs: scalar (string/number/bool/null — see PHP expression)
    delivery: scalar (string/number/bool/null — see PHP expression)
    spend: scalar (string/number/bool/null — see PHP expression)
    meta_spend: scalar (string/number/bool/null — see PHP expression)
    recorded_spend: scalar (string/number/bool/null — see PHP expression)
    profit: scalar (string/number/bool/null — see PHP expression)
    roas: number
  }
  days: scalar (string/number/bool/null — see PHP expression)
  rows: array of {
    date: scalar (string/number/bool/null — see PHP expression)
    orders: scalar (string/number/bool/null — see PHP expression)
    revenue: scalar (string/number/bool/null — see PHP expression)
    cogs: scalar (string/number/bool/null — see PHP expression)
    delivery: scalar (string/number/bool/null — see PHP expression)
    spend: scalar (string/number/bool/null — see PHP expression)
    profit: scalar (string/number/bool/null — see PHP expression)
    roas: number
  }
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Ads/RecordSpend`

- File: `resources/js/Pages/Ads/RecordSpend.jsx` · default export `RecordSpend`
- Rendered by: `MetaAdsController@record` — `app/Http/Controllers/MetaAdsController.php:24` · props expression: `[ 'rows' => $this->ads->spendRows($biz, $this->days($r)), 'accounts' => $this->ads->accounts($biz), 'days' => $this->days($r), 'total' => round(array_sum(array…`
- Page-local partials included in the call tables: `resources/js/Pages/Ads/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/ads/record-spend` | `ads.record` | ['auth', 'verified', 'totp'] | shop · ads · view |

**Props**

- `rows` (server; JSX) — PHP: `$this->ads->spendRows($biz, $this->days($r))`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  amount: number
  note: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  platform: scalar (string/number/bool/null — see PHP expression)
  account: scalar (string/number/bool/null — see PHP expression)
  by: scalar (string/number/bool/null — see PHP expression)
}
```
- `accounts` (server; JSX) — PHP: `$this->ads->accounts($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
}
```
- `days` (server; JSX) — PHP: `$this->days($r)`
- `total` (server; JSX) — PHP: `round(array_sum(array_column($this->ads->spendRows($biz, $this->days($r)), 'amount')), 2)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Ads/RecordSpend.jsx:7` — `platform`, `amount`, `txn_date`, `campaign`, `note`, `account_id`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/ads/spend'` | `ads.spend.store` | `preserveScroll`, `onSuccess` | `Ads/RecordSpend.jsx:16` |
| `router.delete` | DELETE | ``/ads/spend/${r.id}`` | `ads.spend.destroy` | `preserveScroll` | `Ads/RecordSpend.jsx:54` |


## Auth

### `Auth/ConfirmPassword`

- File: `resources/js/Pages/Auth/ConfirmPassword.jsx` · default export `ConfirmPassword`
- Rendered by: `ConfirmablePasswordController@show` — `app/Http/Controllers/Auth/ConfirmablePasswordController.php:20` · no props argument

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/confirm-password` | `password.confirm` | 'auth' | account · view |

**Props**

No page props. Shared props only (see Global contract).

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/ConfirmPassword.jsx:7` — `password`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('password.confirm')` | `password.confirm` | — | `Auth/ConfirmPassword.jsx:13` |

### `Auth/ForgotPassword`

- File: `resources/js/Pages/Auth/ForgotPassword.jsx` · default export `ForgotPassword`
- Rendered by: `PasswordResetLinkController@create` — `app/Http/Controllers/Auth/PasswordResetLinkController.php:20` · props expression: `[ 'status' => session('status'), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/forgot-password` | `password.request` | 'guest' | public |

**Props**

- `status` (server; JSX) — PHP: `session('status')`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/ForgotPassword.jsx:6` — `email`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('password.email')` | `password.email` | — | `Auth/ForgotPassword.jsx:10` |

### `Auth/Login`

- File: `resources/js/Pages/Auth/Login.jsx` · default export `Login`
- Rendered by: `AuthenticatedSessionController@create` — `app/Http/Controllers/Auth/AuthenticatedSessionController.php:21` · props expression: `[ 'canResetPassword' => Route::has('password.request'), 'status' => session('status'), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/login` | `login` | 'guest' | public |

**Props**

- `canResetPassword` (server; JSX) — PHP: `Route::has('password.request')`
- `status` (server; JSX) — PHP: `session('status')`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/Login.jsx:7` — `email`, `password`, `remember`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('login')` | `login` | — | `Auth/Login.jsx:29` |

### `Auth/Register`

- File: `resources/js/Pages/Auth/Register.jsx` · default export `Register`
- Rendered by: `RegisteredUserController@create` — `app/Http/Controllers/Auth/RegisteredUserController.php:50` · props expression: `[ 'pack' => $pack ? $packData($pack) : null, // A pack is mandatory (owner rule): the form either shows // the pack picked on /pricing, or a picker over every …`
- Shared props read directly in this file: `errors`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/register` | `register` | 'guest' | public |

**Props**

- `pack` (server; JSX) — PHP: `$pack ? $packData($pack) : null`

```
pack: {
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `packs` (server; JSX, default `[]`) — PHP: `PointPack::where('is_active', true)->orderBy('price_bdt')->get() ->map($packData)->values()`

```
packs: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price_bdt: scalar (string/number/bool/null — see PHP expression)
  validity_type: scalar (string/number/bool/null — see PHP expression)
  credits: scalar (string/number/bool/null — see PHP expression)
  A: scalar (string/number/bool/null — see PHP expression)
}
```
- `onboardingFee` (server; JSX) — PHP: `app(TokenService::class)->onboardingFee()`
- `verifyEnabled` (server; JSX, default `false`) — PHP: `app(RegistrationVerificationService::class)->enabled()`
- `verifyChannel` (server; JSX, default `'email'`) — PHP: `app(RegistrationVerificationService::class)->channel()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/Register.jsx:34` — `name`, `shop_name`, `email`, `mobile`, `password`, `password_confirmation`, `pack_id`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('register')` | `register` | — | `Auth/Register.jsx:55` |

### `Auth/ResetPassword`

- File: `resources/js/Pages/Auth/ResetPassword.jsx` · default export `ResetPassword`
- Rendered by: `NewPasswordController@create` — `app/Http/Controllers/Auth/NewPasswordController.php:24` · props expression: `[ 'email' => $request->email, 'token' => $request->route('token'), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reset-password/{token}` | `password.reset` | 'guest' | public |

**Props**

- `email` (server; JSX) — PHP: `$request->email`
- `token` (server; JSX) — PHP: `$request->route('token')`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/ResetPassword.jsx:7` — `token`, `email`, `password`, `password_confirmation`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('password.store')` | `password.store` | — | `Auth/ResetPassword.jsx:18` |

### `Auth/TotpChallenge`

- File: `resources/js/Pages/Auth/TotpChallenge.jsx` · default export `TotpChallenge`
- Rendered by: `TotpController@challenge` — `app/Http/Controllers/Auth/TotpController.php:81` · no props argument

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/totp/challenge` | `totp.challenge` | 'auth' | account · view |

**Props**

No page props. Shared props only (see Global contract).

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/TotpChallenge.jsx:6` — `code`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('totp.challenge.verify')` | `totp.challenge.verify` | — | `Auth/TotpChallenge.jsx:10` |
| `Link` | POST | `route('logout')` | `logout` | — | `Auth/TotpChallenge.jsx:29` |

### `Auth/TotpSetup`

- File: `resources/js/Pages/Auth/TotpSetup.jsx` · default export `TotpSetup`
- Rendered by: `TotpController@setup` — `app/Http/Controllers/Auth/TotpController.php:42` · props expression: `[ 'secret' => $secret, 'qrSvg' => $this->totp->qrSvg($user, $secret, $issuer), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/totp/setup` | `totp.setup` | 'auth' | account · view |

**Props**

- `secret` (server; JSX) — PHP: `$secret`
- `qrSvg` (server; JSX) — PHP: `$this->totp->qrSvg($user, $secret, $issuer)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/TotpSetup.jsx:6` — `code`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('totp.setup.confirm')` | `totp.setup.confirm` | — | `Auth/TotpSetup.jsx:10` |
| `Link` | POST | `route('logout')` | `logout` | — | `Auth/TotpSetup.jsx:32` |

### `Auth/VerifyEmail`

- File: `resources/js/Pages/Auth/VerifyEmail.jsx` · default export `VerifyEmail`
- Rendered by: `EmailVerificationPromptController@__invoke` — `app/Http/Controllers/Auth/EmailVerificationPromptController.php:20` · props expression: `['status' => session('status')]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/verify-email` | `verification.notice` | 'auth' | account · view |

**Props**

- `status` (server; JSX) — PHP: `session('status')`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/VerifyEmail.jsx:6` — initial value not an object literal: `None`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `route('verification.send')` | `verification.send` | — | `Auth/VerifyEmail.jsx:10` |
| `Link` | POST | `route('logout')` | `logout` | — | `Auth/VerifyEmail.jsx:27` |

### `Auth/VerifyRegistration`

- File: `resources/js/Pages/Auth/VerifyRegistration.jsx` · default export `VerifyRegistration`
- Rendered by: `RegistrationVerificationController@show` — `app/Http/Controllers/Auth/RegistrationVerificationController.php:32` · props expression: `[ 'shopName' => $user->business_id ? (string) (Business::whereKey($user->business_id)->value('name') ?? '') : '', 'channels' => $row?->channels ?? $this->svc->…`
- Shared props read directly in this file: `flash`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/register/verify` | `registration.verify` | 'auth' | account · view |

**Props**

- `shopName` (server; JSX, default `''`) — PHP: `$user->business_id ? (string) (Business::whereKey($user->business_id)->value('name') ?? '') : ''`
- `channels` (server; JSX, default `'email'`) — PHP: `$row?->channels ?? $this->svc->channel()`
- `maskedEmail` (server; JSX, default `''`) — PHP: `$this->svc->maskedEmail($user)`
- `maskedPhone` (server; JSX, default `''`) — PHP: `$this->svc->maskedPhone($user)`
- `cooldown` (server; JSX, default `0`) — PHP: `$this->svc->cooldownSeconds($user)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Auth/VerifyRegistration.jsx:8` — `code`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `route('registration.verify.resend')` | `registration.verify.resend` | — | `Auth/VerifyRegistration.jsx:26` |
| `router.post` | POST | `route('logout')` | `logout` | — | `Auth/VerifyRegistration.jsx:87` |
| `useForm.post` | POST | `route('registration.verify.store')` | `registration.verify.store` | — | `Auth/VerifyRegistration.jsx:21` |


## Billing

### `Billing/Index`

- File: `resources/js/Pages/Billing/Index.jsx` · default export `Index`
- Rendered by: `BillingController@index` — `app/Http/Controllers/BillingController.php:80` · props expression: `[ 'balance' => (int) $wallet->balance, 'pointsPerOrder' => $this->tokens->pointsPerOrder(), 'threshold' => $this->tokens->lowThreshold(), 'blocked' => $this->t…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/billing` | `billing` | ['auth', 'verified', 'totp'] | shop · billing · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($user && $user->business_id, 403);`

**Props**

- `balance` (server; JSX) — PHP: `(int) $wallet->balance`
- `pointsPerOrder` (server; JSX) — PHP: `$this->tokens->pointsPerOrder()`
- `threshold` (server; JSX) — PHP: `$this->tokens->lowThreshold()`
- `blocked` (server; JSX) — PHP: `$this->tokens->blocked($biz)`
- `low` (server; JSX) — PHP: `$this->tokens->isLow($biz)`
- `pendingApproval` (server; JSX) — PHP: `Business::find($biz)?->status === 'pending'`
- `pack` (server; JSX) — PHP: `$wallet->pack_id ? [ 'name' => $wallet->packName(), 'feature_labels' => collect(app(\App\Services\PlanFeatureService::class)->featuresForBusiness($biz)) ->map(fn ($f) => \App\Models\PointPack::FEATURE_CATALOG[$f] ?? $f)->all(), 'validity_t…`

```
pack: {
  name: scalar (string/number/bool/null — see PHP expression)
  feature_labels: array of scalar/object (row fields not read by name in JSX)
  validity_type: scalar (string/number/bool/null — see PHP expression)
  cycle_start: string
  cycle_end: string
  wallet_expires_at: string
}
```
- `packs` (server; JSX) — PHP: `PointPack::where('is_active', true)->orderBy('sort')->orderBy('id')->get() ->map(fn ($p) => [ 'id' => $p->id, 'name' => $p->name, 'price_bdt' => (float) $p->price_bdt, 'credits' => (int) $p->credits, 'validity_type' => $p->validity_type, '…`

```
packs: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price_bdt: number
  credits: number
  validity_type: scalar (string/number/bool/null — see PHP expression)
  rate: number
  feature_labels: array of scalar/object (row fields not read by name in JSX)
}
```
- `onboardingFee` (server; JSX) — PHP: `$this->tokens->onboardingFee()`
- `firstPurchase` (server; JSX) — PHP: `$wallet->first_purchase_at !== null`
- `paymentInstructions` (server; JSX) — PHP: `$this->tokens->paymentInstructions()`
- `platformPayment` (server; JSX) — PHP: `app(\App\Services\PaymentGatewayService::class)->enabledNumbers(null)`

```
platformPayment: array of {
  method: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  number: scalar (string/number/bool/null — see PHP expression)
}
```
- `openClaim` (server; JSX) — PHP: `$openClaim ? $this->claimView($openClaim) : null`

```
openClaim: {
  id: scalar (string/number/bool/null — see PHP expression)
  pack_id: number
  pack_name: scalar (string/number/bool/null — see PHP expression)
  pack_credits: number
  validity_type: scalar (string/number/bool/null — see PHP expression)
  amount_bdt: number
  onboarding_fee_bdt: number
  total_bdt: number
  status: scalar (string/number/bool/null — see PHP expression)
  method: scalar (string/number/bool/null — see PHP expression)
  sender_number: scalar (string/number/bool/null — see PHP expression)
  trx_id: scalar (string/number/bool/null — see PHP expression)
  admin_note: scalar (string/number/bool/null — see PHP expression)
  when: string
  decided_at: string
}
```
- `pastClaims` (server; JSX) — PHP: `$pastClaims->map(fn ($c) => $this->claimView($c))->all()`

```
pastClaims: array of {
  status: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  pack_name: scalar (string/number/bool/null — see PHP expression)
  total_bdt: scalar (string/number/bool/null — see PHP expression)
  onboarding_fee_bdt: scalar (string/number/bool/null — see PHP expression)
  amount_bdt: scalar (string/number/bool/null — see PHP expression)
  when: scalar (string/number/bool/null — see PHP expression)
}
```
- `pastClaimsTotal` (server; JSX) — PHP: `$pastClaimsTotal`
- `preselectedPackId` (server; JSX) — PHP: `$preselected`
- `ledger` (server; JSX) — PHP: `[ 'data' => $ledger->getCollection()->map(fn ($r) => [ 'id' => $r->id, 'kind' => $r->kind, 'amount' => (int) $r->amount, 'balance_after' => (int) $r->balance_after, 'note' => $r->note, 'invoice' => $r->order_id ? ($orderInvoices[$r->order_…`

```
ledger: {
  data: Laravel paginator {current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}
    data[] row: {
      id: scalar (string/number/bool/null — see PHP expression)
      when: scalar (string/number/bool/null — see PHP expression)
      kind: scalar (string/number/bool/null — see PHP expression)
      invoice: scalar (string/number/bool/null — see PHP expression)
      note: scalar (string/number/bool/null — see PHP expression)
      amount: scalar (string/number/bool/null — see PHP expression)
      balance_after: scalar (string/number/bool/null — see PHP expression)
    }
  current_page: number
  last_page: number
  total: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Billing/Index.jsx:40` — `method`, `sender_number`, `trx_id`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | ``/billing/claims/${claim.id}/submit`` | `billing.claims.submit` | `preserveScroll` | `Billing/Index.jsx:41` |
| `router.post` | POST | `'/billing/claims'` | `billing.claims.store` | `pack_id` | `Billing/Index.jsx:108` |
| `router.get` | GET | `'/billing'` | `billing` | `page` | `Billing/Index.jsx:261` |

### `Billing/PaySimulation`

- File: `resources/js/Pages/Billing/PaySimulation.jsx` · default export `PaySimulation`
- Rendered by: `BillingController@payPage` — `app/Http/Controllers/BillingController.php:164` · props expression: `[ 'claim' => $this->claimView($claim), 'shopName' => $user->business?->name, ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/billing/pay/{claim}` | `billing.pay` | ['auth', 'verified', 'totp'] | shop · billing · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($user && $user->business_id, 403);`
- `abort_unless((int) $claim->business_id === (int) $user->business_id, 404);`

**Props**

- `claim` (server; JSX) — PHP: `$this->claimView($claim)`

```
claim: {
  id: scalar (string/number/bool/null — see PHP expression)
  pack_id: number
  pack_name: scalar (string/number/bool/null — see PHP expression)
  pack_credits: number
  validity_type: scalar (string/number/bool/null — see PHP expression)
  amount_bdt: number
  onboarding_fee_bdt: number
  total_bdt: number
  status: scalar (string/number/bool/null — see PHP expression)
  method: scalar (string/number/bool/null — see PHP expression)
  sender_number: scalar (string/number/bool/null — see PHP expression)
  trx_id: scalar (string/number/bool/null — see PHP expression)
  admin_note: scalar (string/number/bool/null — see PHP expression)
  when: string
  decided_at: string
}
```
- `shopName` (server; JSX) — PHP: `$user->business?->name`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/billing/pay/${claim.id}/complete`` | `billing.pay.complete` | `wallet_number` | `Billing/PaySimulation.jsx:51` |


## CallCenter

### `CallCenter/Dashboard`

- File: `resources/js/Pages/CallCenter/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `CallCenterController@dashboard` — `app/Http/Controllers/CallCenterController.php:225` · props expression: `[ 'shell' => $this->shellProps($request, $biz), ] + $this->callReports->dashboardData($biz, $request->user())`
- Note: `$this->callReports->dashboardData($biz, $request->user())` resolved from app/Services/CallCenter/CallReportService.php::dashboardData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/dashboard` | `callcenter.dashboard` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Props**

- `shell` (server; JSX) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `stats` (server; JSX) — PHP: `[ 'calls_today' => $callsToday, 'answered_pct' => $callsToday > 0 ? (int) round($answeredToday / $callsToday * 100) : null, 'confirmed_today' => $confirmedToday, 'not_called' => $nocallCount, 'late' => $lateCount, 'with_owner' => $ownerCou…`

```
stats: {
  calls_today: number
  answered_pct: number
  confirmed_today: number
  not_called: number
  late: number
  with_owner: number
  minutes: number
  low_balance: scalar (string/number/bool/null — see PHP expression)
  callbacks_due: number
}
```
- `hours` (server; JSX, default `[]`) — PHP: `$hours`

```
hours: array of {
  hour: scalar (string/number/bool/null — see PHP expression)
  count: scalar (string/number/bool/null — see PHP expression)
  peak: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
}
```
- `callbacks_preview` (server; JSX, default `[]`) — PHP: `array_slice($missed, 0, 2)`

```
callbacks_preview: array of scalar/object (row fields not read by name in JSX)
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `CallCenter/History`

- File: `resources/js/Pages/CallCenter/History.jsx` · default export `History`
- Rendered by: `CallCenterController@history` — `app/Http/Controllers/CallCenterController.php:349` · props expression: `[ 'shell' => $this->shellProps($request, $biz), 'filters' => [ 'status' => $statusFilter, 'staff' => $isOwner ? $staffFilter : 'all', ], 'staff_options' => $st…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/history` | `callcenter.history` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Props**

- `shell` (server; JSX) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `filters` (server; JSX, default `{ status: 'all', staff: 'all' }`) — PHP: `[ 'status' => $statusFilter, 'staff' => $isOwner ? $staffFilter : 'all', ]`

```
filters: {
  status: string
  staff: string
}
```
- `staff_options` (server; JSX, default `[]`) — PHP: `$staffOptions`

```
staff_options: array of {
  value: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
}
```
- `rows` (server; JSX, default `[]`) — PHP: `$items->map(function (CallEvidence $ev) use ($userNames, $invoices, $now) { $at = $ev->started_at ?? $ev->created_at ?? $now; $answered = $ev->status === 'answered'; return [ 'id' => (int) $ev->id, 'customer_name' => (string) ($ev->custome…`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  customer_name: scalar (string/number/bool/null — see PHP expression)
  customer_phone: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  staff_name: scalar (string/number/bool/null — see PHP expression)
  direction: scalar (string/number/bool/null — see PHP expression)
  ago_minutes: scalar (string/number/bool/null — see PHP expression)
  duration_seconds: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  recording_url: scalar (string/number/bool/null — see PHP expression)
}
```
- `pagination` (server; JSX, default `{ current: 1, last: 1, total: 0 }`) — PHP: `[ 'current' => $page->currentPage(), 'last' => max(1, $page->lastPage()), 'total' => $page->total(), ]`

```
pagination: {
  current: number
  last: number
  total: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/call-center/history'` | `callcenter.history` | `status`, `...(shell.is_owner ? { staff: next.staff`, `page` | `CallCenter/History.jsx:18` |

### `CallCenter/Inactive`

- File: `resources/js/Pages/CallCenter/Inactive.jsx` · default export `Inactive`
- Rendered by: `middleware` — `app/Http/Middleware/CallCenterSetupGate.php:124` · no props argument

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/dashboard` | `callcenter.dashboard` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/orders` | `callcenter.orders` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/missed` | `callcenter.missed` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/history` | `callcenter.history` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/report` | `callcenter.report` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/setup` | `callcenter.setup` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/auto` | `callcenter.auto` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/ai-review` | `callcenter.aiReview` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |
| GET | `/call-center/team` | `callcenter.team` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

_rendered by CallCenterSetupGate with HTTP 403 instead of the page, for staff while Call Center setup is incomplete._

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort(403);`
- `abort(403, __('Finish call setup first'));`
- `abort(403, __('You do not have permission to see this page.'));`
- `if ($user->isPlatformAdmin()) {`

**Props**

No page props. Shared props only (see Global contract).

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `CallCenter/Missed`

- File: `resources/js/Pages/CallCenter/Missed.jsx` · default export `Missed`
- Rendered by: `CallCenterController@missed` — `app/Http/Controllers/CallCenterController.php:288` · props expression: `[ 'shell' => $this->shellProps($request, $biz), 'rows' => $rows, ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/missed` | `callcenter.missed` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `$adminAll = $request->user()?->is_platform_admin && ShopContext::id($request) <= 0;`

**Props**

- `shell` (server; JSX, default `{}`) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `rows` (server; JSX, default `[]`) — PHP: `$rows`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  tries: scalar (string/number/bool/null — see PHP expression)
  ago_minutes: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  order_id: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/call-center/missed/${callbackId}/result`` | `callcenter.missed.result` | `result` | `CallCenter/Missed.jsx:27` |

### `CallCenter/Orders`

- File: `resources/js/Pages/CallCenter/Orders.jsx` · default export `Orders`
- Rendered by: `CallCenterController@orders` — `app/Http/Controllers/CallCenterController.php:246` · props expression: `[ 'shell' => $this->shellProps($request, $biz), 'initial_tab' => $tab, 'initial_filter' => $filter, 'orders' => $this->callReports->orderCallRows($biz, $user),…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/orders` | `callcenter.orders` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Props**

- `shell` (server; JSX) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `initial_tab` (server; JSX, default `'list'`) — PHP: `$tab`
- `initial_filter` (server; JSX, default `'all'`) — PHP: `$filter`
- `orders` (server; JSX, default `[]`) — PHP: `$this->callReports->orderCallRows($biz, $user)`

```
orders: array of {
  state: scalar (string/number/bool/null — see PHP expression)
  category: scalar (string/number/bool/null — see PHP expression)
  late: scalar (string/number/bool/null — see PHP expression)
}
```
- `auto` (server; JSX, default `null`) — PHP: `$isOwner ? [ 'enabled' => (bool) $account->auto_call_enabled, 'key1_action' => (string) ($account->auto_key1_action ?: 'confirm'), 'key2_action' => (string) ($account->auto_key2_action ?: 'tag'), 'announcement' => (string) ($account->auto_…`

```
auto: {
  enabled: bool
  key1_action: string
  key2_action: string
  announcement: string
  today_report: {
    total: number
    talked: number
    confirmed: number
    retry: scalar (string/number/bool/null — see PHP expression)
  }
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/call-center/auto/settings'` | `callcenter.auto.settings` | `<payload>` | `CallCenter/Orders.jsx:57` |
| `router.post` | POST | `'/call-center/auto/run'` | `callcenter.auto.run` | `order_ids` | `CallCenter/Orders.jsx:74` |

### `CallCenter/Report`

- File: `resources/js/Pages/CallCenter/Report.jsx` · default export `Report`
- Rendered by: `CallCenterController@report` — `app/Http/Controllers/CallCenterController.php:385` · props expression: `[ 'shell' => $this->shellProps($request, $biz), 'report' => $this->callReports->staffReport($biz, $request->user()), 'review_tags' => OrderCallService::REVIEW_…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/report` | `callcenter.report` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Props**

- `shell` (server; JSX) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `report` (server; JSX) — PHP: `$this->callReports->staffReport($biz, $request->user())`

```
report: {
  is_owner: bool
  late_minutes: scalar (string/number/bool/null — see PHP expression)
  summary: {
    total_calls: number
    answered_pct: number
    confirmed_orders: number
    avg_delay: number
  }
  rows: array of {
    staff_name: scalar (string/number/bool/null — see PHP expression)
    calls: scalar (string/number/bool/null — see PHP expression)
    answered: scalar (string/number/bool/null — see PHP expression)
    confirmed: scalar (string/number/bool/null — see PHP expression)
    no_answer: scalar (string/number/bool/null — see PHP expression)
    avg_delay: number
    is_late: bool
  }
  talked_calls: array of scalar/object (row fields not read by name in JSX)
}
```
- `review_tags` (server; JSX, default `[]`) — PHP: `OrderCallService::REVIEW_TAGS`

```
review_tags: array of scalar/object (row fields not read by name in JSX)
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/call-center/reviews'` | `callcenter.reviews.store` | `call_evidence_id`, `tags`, `note` | `CallCenter/Report.jsx:29` |

### `CallCenter/Setup`

- File: `resources/js/Pages/CallCenter/Setup.jsx` · default export `Setup`
- Rendered by: `CallCenterController@setup` — `app/Http/Controllers/CallCenterController.php:192` · props expression: `[ 'shell' => $this->shellProps($request, $biz), 'setup' => $setup, 'account' => [ 'package_id' => $pkg?->id, 'package_key' => $pkg?->key, 'package_name' => $pk…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/call-center/setup` | `callcenter.setup` | ['auth', 'verified', 'totp']; 'callcenter.gate' | shop · callcenter · view |

**Props**

- `shell` (server; JSX) — PHP: `$this->shellProps($request, $biz)`

```
shell: {
  is_owner: bool
  actor_id: number
  actor_name: string
  setup_done: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  minutes: number
  low_balance: bool
  block_reason: string
  telephony_mode: scalar (string/number/bool/null — see PHP expression)
  payment_numbers: {
    bKash: string
    Nagad: string
  }
  pending_renewal: {
    id: number
    kind: string
    title: string
    amount: number
    method: string
    from_number: string
    trx_id: string
    status: string
    reject_reason: scalar (string/number/bool/null — see PHP expression)
    meta: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `setup` (server; JSX) — PHP: `$setup`

```
setup: {
  steps: array of {
    *: scalar (string/number/bool/null — see PHP expression)
  }
  current_step: bool
  done: bool
  left: number
  done_count: number
}
```
- `account` (server; JSX) — PHP: `[ 'package_id' => $pkg?->id, 'package_key' => $pkg?->key, 'package_name' => $pkg?->name, 'package_price' => $pkg && $pkg->price_monthly !== null ? (float) $pkg->price_monthly : null, 'staff_limit' => $this->callStaff->staffLimit($biz), 'nu…`

```
account: {
  package_id: scalar (string/number/bool/null — see PHP expression)
  package_key: scalar (string/number/bool/null — see PHP expression)
  package_name: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  staff_limit: number
  number_mode: scalar (string/number/bool/null — see PHP expression)
  own_number: bool
  late_minutes: scalar (string/number/bool/null — see PHP expression)
  fee_overdue: bool
}
```
- `packages` (server; JSX, default `[]`) — PHP: `$this->callConfig->packages()`

```
packages: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  key: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price_monthly: number
  staff_limit: scalar (string/number/bool/null — see PHP expression)
  features: array of scalar/object (row fields not read by name in JSX)
  is_contact_only: bool
  is_popular: bool
}
```
- `available_numbers` (server; JSX, default `[]`) — PHP: `$availableNumbers`

```
available_numbers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  number: scalar (string/number/bool/null — see PHP expression)
  fee: scalar (string/number/bool/null — see PHP expression)
}
```
- `install_fee` (server; JSX, default `300`) — PHP: `$this->callConfig->installFee()`
- `shared_number` (server) — PHP: `$this->callConfig->sharedNumber()`
- `staff` (server; JSX, default `[]`) — PHP: `$this->callStaff->activeList($biz)`

```
staff: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  user_id: number
  name: string
  phone: string
}
```
- `hrm_candidates` (server; JSX, default `[]`) — PHP: `$this->callStaff->hrmCandidates($biz)`

```
hrm_candidates: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  role: scalar (string/number/bool/null — see PHP expression)
}
```
- `minute_packs` (server; JSX, default `[]`) — PHP: `$this->callConfig->minutePacks()`

```
minute_packs: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  amount: number
  minutes: number
  is_featured: bool
}
```
- `rate` (server; JSX, default `1`) — PHP: `$this->callConfig->perMinuteRate()`
- `pending_payments` (server; JSX, default `{}`) — PHP: `$pending`

```
pending_payments: array of {
  package: scalar (string/number/bool/null — see PHP expression)
  number: scalar (string/number/bool/null — see PHP expression)
  minutes: scalar (string/number/bool/null — see PHP expression)
}
```
- `rejected_payments` (server; JSX, default `{}`) — PHP: `$rejected`

```
rejected_payments: array of {
  package: scalar (string/number/bool/null — see PHP expression)
  number: scalar (string/number/bool/null — see PHP expression)
  minutes: scalar (string/number/bool/null — see PHP expression)
}
```
- `just_done` (server; JSX, default `false`) — PHP: `(bool) $request->session()->pull('cc_just_done', false)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/call-center/package-contact'` | `callcenter.package.contact` | `phone` | `CallCenter/Setup.jsx:21` |
| `router.post` | POST | `'/call-center/number/shared'` | `callcenter.number.shared` | — | `CallCenter/Setup.jsx:153` |
| `router.post` | POST | `'/call-center/staff'` | `callcenter.staff.store` | `user_id`, `phone` | `CallCenter/Setup.jsx:323` |
| `router.delete` | DELETE | ``/call-center/staff/${target.id}`` | `callcenter.staff.destroy` | `preserveScroll`, `onFinish` | `CallCenter/Setup.jsx:344` |
| `router.post` | POST | `'/call-center/test-call'` | `callcenter.testCall` | — | `CallCenter/Setup.jsx:530` |
| `router.post` | POST | `'/call-center/settings/late-minutes'` | `callcenter.settings.late` | `late_minutes` | `CallCenter/Setup.jsx:573` |


## Customers

### `Customers/Index`

- File: `resources/js/Pages/Customers/Index.jsx` · default export `CustomersIndex`
- Rendered by: `CustomersController@index` — `app/Http/Controllers/CustomersController.php:80` · props expression: `[ 'customers' => $rows, 'q' => $q, 'stats' => [ 'total' => $customers->count(), 'aov' => $filteredCount > 0 ? (int) round($filteredSum / $filteredCount) : 0, '…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/customers` | `customers.index` | ['auth', 'verified', 'totp'] | shop · customers · view |

**Props**

- `customers` (server; JSX) — PHP: `$rows`

```
customers: array of {
  orders: number
  delivered: number
  success_rate: number
  spent: number
  last_order: string
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  blacklisted: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  district: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
}
```
- `q` (server; JSX) — PHP: `$q`
- `stats` (server; JSX) — PHP: `[ 'total' => $customers->count(), 'aov' => $filteredCount > 0 ? (int) round($filteredSum / $filteredCount) : 0, 'clv' => $customers->count() > 0 ? (int) round($filteredSum / $customers->count()) : 0, ]`

```
stats: {
  total: number
  aov: number
  clv: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Customers/Index.jsx:11` — `name`, `phone`, `address`, `district`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/customers'` | `customers.index` | `q` | `Customers/Index.jsx:13` |
| `form.post` | POST | `'/customers'` | `customers.store` | `onSuccess` | `Customers/Index.jsx:14` |
| `router.get` | GET | ``/customers/${c.id}`` | `customers.upload` | — | `Customers/Index.jsx:41` |

### `Customers/Show`

- File: `resources/js/Pages/Customers/Show.jsx` · default export `CustomerShow`
- Rendered by: `CustomersController@show` — `app/Http/Controllers/CustomersController.php:105` · props expression: `[ 'customer' => array_merge([ 'id' => $customer->id, 'name' => $customer->name, 'phone' => $customer->phone, 'email' => $customer->email, 'address' => $custome…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/customers/{customer}` | `customers.show` | ['auth', 'verified', 'totp'] | shop · customers · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($customer->business_id === $this->bizId($request), 404);`

**Props**

- `customer` (server; JSX) — PHP: `array_merge([ 'id' => $customer->id, 'name' => $customer->name, 'phone' => $customer->phone, 'email' => $customer->email, 'address' => $customer->address, 'district' => $customer->district, 'area' => $customer->area, 'blacklisted' => (bool…`

```
customer: {
  name: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  district: scalar (string/number/bool/null — see PHP expression)
  area: scalar (string/number/bool/null — see PHP expression)
  email: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  blacklisted: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  delivered: scalar (string/number/bool/null — see PHP expression)
  success_rate: scalar (string/number/bool/null — see PHP expression)
  spent: scalar (string/number/bool/null — see PHP expression)
  since: scalar (string/number/bool/null — see PHP expression)
  last_order: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
}
```
- `orders` (server; JSX) — PHP: `$orders`

```
orders: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  total: number
  date: string
}
```
- `ordersTotal` (server; JSX) — PHP: `$ordersTotal`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Customers/Show.jsx:9` — `name`, `address`, `district`, `area`, `email`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.patch` | PATCH | ``/customers/${customer.id}`` | `customers.update` | `preserveScroll` | `Customers/Show.jsx:10` |
| `router.post` | POST | ``/customers/${customer.id}/blacklist`` | `customers.blacklist` | — | `Customers/Show.jsx:23` |
| `router.delete` | DELETE | ``/customers/${customer.id}`` | `customers.destroy` | — | `Customers/Show.jsx:24` |
| `router.get` | GET | ``/orders/${o.id}`` | `orders.pos` | — | `Customers/Show.jsx:65` |

### `Customers/Upload`

- File: `resources/js/Pages/Customers/Upload.jsx` · default export `CustomerUpload`
- Rendered by: `CustomersController@upload` — `app/Http/Controllers/CustomersController.php:179` · props expression: `[ 'history' => CustomerUpload::where('business_id', $this->bizId($request))->latest('id')->limit(20)->get() ->map(fn ($u) => ['id' => $u->id, 'file' => $u->fil…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/customers/upload` | `customers.upload` | ['auth', 'verified', 'totp'] | shop · customers · view |

**Props**

- `history` (server; JSX) — PHP: `CustomerUpload::where('business_id', $this->bizId($request))->latest('id')->limit(20)->get() ->map(fn ($u) => ['id' => $u->id, 'file' => $u->file_name, 'imported' => (int) $u->imported, 'skipped' => (int) $u->skipped, 'status' => $u->statu…`

```
history: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  file: scalar (string/number/bool/null — see PHP expression)
  imported: number
  skipped: number
  status: scalar (string/number/bool/null — see PHP expression)
  date: string
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Customers/Upload.jsx:7` — `file`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/customers/upload'` | `customers.upload.store` | `forceFormData`, `onSuccess` | `Customers/Upload.jsx:10` |


## Dashboard

### `Dashboard`

> **OUT OF REDESIGN SCOPE.** The seller dashboard was already refactored in AI Studio. Do not redesign or restyle this page. Props are listed briefly below only so the shared shell (sidebar / topbar / notifications / points chip) can be built around it unchanged. The admin `Platform/Dashboard` IS in scope.

- File: `resources/js/Pages/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `DashboardController@index` — `app/Http/Controllers/DashboardController.php:71` · props expression: `[ 'billing' => (function () use ($biz) { if (! $biz || ! \Illuminate\Support\Facades\Schema::hasTable('business_wallets')) { return null; } $tokens = app(\App\…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/dashboard` | `dashboard` | ['auth', 'verified', 'totp'] | shop · dashboard · view |

**Props**

- `billing` (server; JSX) — PHP: `(function () use ($biz) { if (! $biz || ! \Illuminate\Support\Facades\Schema::hasTable('business_wallets')) { return null; } $tokens = app(\App\Services\TokenService::class); $wallet = $tokens->wallet($biz); $endingSoon = ($wallet?->cycle_…`

```
billing: {
  balance: number
  blocked: scalar (string/number/bool/null — see PHP expression)
  low: scalar (string/number/bool/null — see PHP expression)
  ending_soon: bool
  cycle_end: string
  wallet_expires_at: string
}
```
- `my` (server; JSX) — PHP: `$this->stats->myDashboard($biz, $fromStr, $basis, $toStr)`

```
my: {
  from: scalar (string/number/bool/null — see PHP expression)
  to: array of scalar/object (row fields not read by name in JSX)
  days: number
  range_label: string
  range_short: string
  prev_from: scalar (string/number/bool/null — see PHP expression)
  prev_to: scalar (string/number/bool/null — see PHP expression)
  prev_label: string
  day: scalar (string/number/bool/null — see PHP expression)
  is_today: bool
  day_label: string
  day_short: string
  prev_short: string
  prev_iso: scalar (string/number/bool/null — see PHP expression)
  until_hour: number
  basis: scalar (string/number/bool/null — see PHP expression)
  kpis: array of {
    orders: {
      value: scalar (string/number/bool/null — see PHP expression)
    }
    revenue: {
      value: scalar (string/number/bool/null — see PHP expression)
    }
    profit: scalar (string/number/bool/null — see PHP expression)
  }
  pending_web: number
  revenue_all_time: number
  web_series: array of {
    date: string
    web: number
    inc: number
    *: scalar (string/number/bool/null — see PHP expression)
  }
  sources: array of {
    label: scalar (string/number/bool/null — see PHP expression)
    count: number
    value: scalar (string/number/bool/null — see PHP expression)
  }
  channels: array of {
    label: scalar (string/number/bool/null — see PHP expression)
    count: number
    value: scalar (string/number/bool/null — see PHP expression)
  }
  counts30: array of {
    date: string
    created: number
    sent: number
  }
  hourly_day: scalar (string/number/bool/null — see PHP expression)
  hourly_prev: scalar (string/number/bool/null — see PHP expression)
  top_products: array of {
    sku: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    return_pct: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `history` (server; JSX) — PHP: `$this->stats->historySummary($biz)`

```
history: {
  orders: number
  booked_value: number
  delivered: number
  revenue: number
  returned: number
  cancelled: number
}
```
- `ov` (server; JSX) — PHP: `$this->stats->overview($biz, $fromStr, $toStr)`

```
ov: {
  received: number
  approved: scalar (string/number/bool/null — see PHP expression)
  processing: scalar (string/number/bool/null — see PHP expression)
  shipped: scalar (string/number/bool/null — see PHP expression)
  delivered: scalar (string/number/bool/null — see PHP expression)
  cancelled: scalar (string/number/bool/null — see PHP expression)
  cancelled_pct: number
  returned: scalar (string/number/bool/null — see PHP expression)
  incomplete: scalar (string/number/bool/null — see PHP expression)
  web: number
  revenue: scalar (string/number/bool/null — see PHP expression)
  revenue_prev: scalar (string/number/bool/null — see PHP expression)
  revenue_pct: number
  profit: scalar (string/number/bool/null — see PHP expression)
  ad_spend: number
  courier_cost: number
  pending_cod: number
  sent: number
}
```
- `dc` (server; JSX) — PHP: `$this->stats->decision($biz)`

```
dc: {
  confidence: number
  live_rules: number
  breaching: number
  open_tasks: number
  critical_open: number
  verdict: string
}
```
- `ops` (server; JSX) — PHP: `$this->stats->operations($biz)`

```
ops: {
  stuck: array of {
    label: string
    count: number
    rules: array of string
    assignee: string
  }
  not_sent_total: number
  courier_rows: array of {
    invoice: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    courier: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
  }
  couriers: array of scalar/object (row fields not read by name in JSX)
}
```
- `prod` (server; JSX) — PHP: `$this->stats->products($biz, $fromStr, $toStr)`

```
prod: {
  top: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    qty: number
  }
  low_rows: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    stock: scalar (string/number/bool/null — see PHP expression)
    sold: scalar (string/number/bool/null — see PHP expression)
  }
  low_total_stock: number
  low_count: number
  total_sold: number
}
```
- `mkt` (server; JSX) — PHP: `$this->stats->marketing($biz, $fromStr, $toStr)`

```
mkt: {
  profit_days: array of {
    label: string
    profit: scalar (string/number/bool/null — see PHP expression)
  }
  ad_spend: number
  ad_revenue: number
  heatmap_hours: array of scalar/object (row fields not read by name in JSX)
  heatmap_weekday: string
}
```
- `team` (server; JSX) — PHP: `$this->stats->team($biz, $fromStr, $toStr)`

```
team: {
  agents: array of {
    rank: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    processed: scalar (string/number/bool/null — see PHP expression)
    processing_pct: scalar (string/number/bool/null — see PHP expression)
    revenue: scalar (string/number/bool/null — see PHP expression)
  }
  customers: {
    total: number
    repeat: number
    one: number
    none: array of scalar/object (row fields not read by name in JSX)
    repeat_rate: array of scalar/object (row fields not read by name in JSX)
    district_label: array of scalar/object (row fields not read by name in JSX)
    district_count: number
    v: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `act` (server; JSX) — PHP: `$this->stats->activity($biz, $fromStr, $toStr)`

```
act: {
  feed: array of {
    text: scalar (string/number/bool/null — see PHP expression)
    invoice: scalar (string/number/bool/null — see PHP expression)
    when: string
  }
  web_day: number
  inc_day: number
  created_day: number
  sent_day: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/dashboard'` | `dashboard` | `from`, `to`, `...(my.basis !== 'approved' ? { basis: m` | `Dashboard.jsx:639` |
| `router.get` | GET | `'/dashboard'` | `dashboard` | `...(!isTodayRange ? { from: my.from, to:`, `...(b !== 'approved' ? { basis: b } : {}` | `Dashboard.jsx:685` |
| `router.reload` | RELOAD | `{ onStart: () => setRefreshing(true), onFinish: () => setRefreshing(false) }` | — | — | `Dashboard.jsx:758` |
| `fetch` | GET | `'/dashboard/earnings'` | `dashboard.earnings` | — | `Dashboard.jsx:88` |


## Delivery

### `Delivery/InvoiceUpload`

- File: `resources/js/Pages/Delivery/InvoiceUpload.jsx` · default export `InvoiceUpload`
- Rendered by: `CourierLedgerController@workbench` — `app/Http/Controllers/CourierLedgerController.php:105` · props expression: `[ 'methods' => $methods->map(fn (CourierMethod $m) => [ 'id' => $m->id, 'label' => $m->label(), 'class' => $m->courierClass(), 'is_active' => $m->is_active, ])…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/delivery/invoice` | `delivery.invoice` | ['auth', 'verified', 'totp'] | shop · delivery · view |

**Props**

- `methods` (server; JSX) — PHP: `$methods->map(fn (CourierMethod $m) => [ 'id' => $m->id, 'label' => $m->label(), 'class' => $m->courierClass(), 'is_active' => $m->is_active, ])->all()`

```
methods: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  class: scalar (string/number/bool/null — see PHP expression)
}
```
- `history` (server; JSX) — PHP: `$this->settlementRows($biz)`

```
history: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  payment_id: scalar (string/number/bool/null — see PHP expression)
  amount: number
  method: scalar (string/number/bool/null — see PHP expression)
  reference: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  status_label: scalar (string/number/bool/null — see PHP expression)
  date: string
  parcels: array of {
    invoice: scalar (string/number/bool/null — see PHP expression)
    amount: number
    allocation_id: scalar (string/number/bool/null — see PHP expression)
    disputed: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `payments` (server; JSX) — PHP: `CourierPayment::with('method')->where('business_id', $biz)->latest()->limit(50)->get() ->map(fn (CourierPayment $p) => [ 'id' => $p->id, 'courier' => $p->method?->label(), 'amount' => (float) $p->amount, 'date' => $p->date?->format('d M Y'…`

```
payments: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  amount: number
  date: string
  reference: scalar (string/number/bool/null — see PHP expression)
  deposit_account: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `receivables` (server; JSX) — PHP: `$money['receivables']`

```
receivables: array of {
  invoice: scalar (string/number/bool/null — see PHP expression)
  unsettled: scalar (string/number/bool/null — see PHP expression)
  expected: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/delivery/invoice/confirm'` | `delivery.invoice.confirm` | `lines` | `Delivery/InvoiceUpload.jsx:44` |
| `router.post` | POST | `'/delivery/invoice/confirm'` | `delivery.invoice.confirm` | `lines`, `source`, `deposit_account` | `Delivery/InvoiceUpload.jsx:61` |
| `router.post` | POST | `'/delivery/payments'` | `delivery.payments.store` | `method_id`, `amount`, `date`, `reference`, `deposit_account`, `allocations` | `Delivery/InvoiceUpload.jsx:78` |
| `router.post` | POST | `'/delivery/pull'` | `delivery.pull` | `method_id` | `Delivery/InvoiceUpload.jsx:206` |
| `router.post` | POST | ``/delivery/allocations/${p.allocation_id}/dispute`` | `delivery.allocations.dispute` | — | `Delivery/InvoiceUpload.jsx:225` |
| `fetch` | POST | `'/delivery/invoice/preview'` | `delivery.invoice.preview` | `<FormData: file>` | `Delivery/InvoiceUpload.jsx:35` |
| `fetch` | POST | `'/delivery/payments/propose'` | `delivery.payments.propose` | `method_id`, `amount` | `Delivery/InvoiceUpload.jsx:69` |

### `Delivery/Ledger`

- File: `resources/js/Pages/Delivery/Ledger.jsx` · default export `Ledger`
- Rendered by: `CourierLedgerController@ledger` — `app/Http/Controllers/CourierLedgerController.php:72` · props expression: `[ 'rows' => collect($data['rows'])->map(fn ($r) => $r['method'] === null ? [ 'courier' => __('Manual (no courier)'), 'class' => 'manual', 'company' => __('Manu…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`
- Note: `$this->moneyProps($biz)` resolved from app/Http/Controllers/CourierLedgerController.php::moneyProps() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/delivery/ledger` | `delivery.ledger` | ['auth', 'verified', 'totp'] | shop · delivery · view |

**Props**

- `rows` (server; JSX) — PHP: `collect($data['rows'])->map(fn ($r) => $r['method'] === null ? [ 'courier' => __('Manual (no courier)'), 'class' => 'manual', 'company' => __('Manual (no courier)'), 'manual' => false, 'delivered' => \App\Models\Order::where('business_id',…`

```
rows: array of {
  courier: scalar (string/number/bool/null — see PHP expression)
  class: string
  company: scalar (string/number/bool/null — see PHP expression)
  manual: bool
  delivered: number
  collected: scalar (string/number/bool/null — see PHP expression)
  settled: scalar (string/number/bool/null — see PHP expression)
  charges: scalar (string/number/bool/null — see PHP expression)
  still: scalar (string/number/bool/null — see PHP expression)
}
```
- `total` (server; JSX) — PHP: `$data['total']`

```
total: {
  collected: scalar (string/number/bool/null — see PHP expression)
  settled: scalar (string/number/bool/null — see PHP expression)
  charges: scalar (string/number/bool/null — see PHP expression)
  still: scalar (string/number/bool/null — see PHP expression)
}
```
- `ratecard` (server; JSX) — PHP: `$methods->map(fn (CourierMethod $m) => [ 'id' => $m->id, 'label' => $m->label(), 'class' => $m->courierClass(), 'charge_inside' => (float) $m->charge_inside_dhaka, 'charge_outside' => (float) $m->charge_outside_dhaka, ])->all()`

```
ratecard: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  class: scalar (string/number/bool/null — see PHP expression)
  charge_inside: scalar (string/number/bool/null — see PHP expression)
  charge_outside: scalar (string/number/bool/null — see PHP expression)
}
```
- `receivables` (server; JSX) — PHP: `$receivables->map(fn ($r) => [ 'invoice' => $r['order']->invoice, 'courier' => $r['order']->courierMethod?->label(), 'cod' => $r['cod'], 'committed_charge' => $r['committed_charge'], 'expected' => $r['expected'], 'settled' => $r['settled']…`

```
receivables: array of {
  courier: scalar (string/number/bool/null — see PHP expression)
  expected: scalar (string/number/bool/null — see PHP expression)
  settled: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  cod: scalar (string/number/bool/null — see PHP expression)
  committed_charge: scalar (string/number/bool/null — see PHP expression)
  difference: scalar (string/number/bool/null — see PHP expression)
  bucket: scalar (string/number/bool/null — see PHP expression)
}
```
- `buckets` (server; JSX) — PHP: `$buckets`

```
buckets: {
  0–7: number
  8–15: number
  16–30: number
  31+: number
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `differences` (server; JSX) — PHP: `$receivables->filter(fn ($r) => $r['difference'] < -0.01 && $r['settled'] > 0)->map(fn ($r) => [ 'invoice' => $r['order']->invoice, 'courier' => $r['order']->courierMethod?->label(), 'type' => 'COD Difference', 'severity' => $r['difference…`

```
differences: array of {
  type: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  severity: scalar (string/number/bool/null — see PHP expression)
  expected: scalar (string/number/bool/null — see PHP expression)
  actual: scalar (string/number/bool/null — see PHP expression)
  difference: scalar (string/number/bool/null — see PHP expression)
  state: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Delivery/Parcels`

- File: `resources/js/Pages/Delivery/Parcels.jsx` · default export `Parcels`
- Rendered by: `DeliveryController@parcels` — `app/Http/Controllers/DeliveryController.php:279` · props expression: `[ 'parcels' => $parcels, 'counts' => $counts, 'status' => $status, 'analysis' => $analysis, 'entries' => $entries, 'filters' => $filters, 'couriers' => $courie…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/delivery/parcels` | `delivery.parcels` | ['auth', 'verified', 'totp'] | shop · delivery · view |

**Props**

- `parcels` (server; JSX) — PHP: `$parcels`

```
parcels: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  customer_name: scalar (string/number/bool/null — see PHP expression)
  customer_phone: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  tags: array of scalar/object (row fields not read by name in JSX)
  product_name: scalar (string/number/bool/null — see PHP expression)
  product_sku: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  courier_label: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  consignment_id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  courier_status: scalar (string/number/bool/null — see PHP expression)
  cod: scalar (string/number/bool/null — see PHP expression)
  call_slot: scalar (string/number/bool/null — see PHP expression)
  call_status: scalar (string/number/bool/null — see PHP expression)
  in_charge: scalar (string/number/bool/null — see PHP expression)
  return_tag: scalar (string/number/bool/null — see PHP expression)
  claim_status: scalar (string/number/bool/null — see PHP expression)
  claim_amount: number
  shipped_at: string
  district: scalar (string/number/bool/null — see PHP expression)
  age_days: number
  day_tag: string
}
```
- `counts` (server; JSX) — PHP: `$counts`

```
counts: {
  In Transit: number
  Assigned for Delivery: number
  Delivered: number
  Cancelled: number
  Pending Entry: number
  Return Pending: number
  Returned: number
  Damage & Lost: number
  All Parcels: number
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `status` (server; JSX) — PHP: `$status`
- `analysis` (server; JSX) — PHP: `$analysis`

```
analysis: array of {
  courier: scalar (string/number/bool/null — see PHP expression)
  delivered: scalar (string/number/bool/null — see PHP expression)
  returned: scalar (string/number/bool/null — see PHP expression)
  return_rate: scalar (string/number/bool/null — see PHP expression)
}
```
- `entries` (server; JSX) — PHP: `$entries`

```
entries: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  mode: scalar (string/number/bool/null — see PHP expression)
  booking_status: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  error: scalar (string/number/bool/null — see PHP expression)
  at: string
}
```
- `filters` (server; JSX) — PHP: `$filters`

```
filters: {
  search: string
  courier: string
  age_from: scalar (string/number/bool/null — see PHP expression)
  age_to: scalar (string/number/bool/null — see PHP expression)
  tag: string
  in_charge: string
}
```
- `couriers` (server; JSX) — PHP: `$couriers`

```
couriers: array of scalar/object (row fields not read by name in JSX)
```
- `incharges` (server; JSX) — PHP: `$incharges`

```
incharges: array of scalar/object (row fields not read by name in JSX)
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.patch` | PATCH | ``/delivery/parcels/${id}`` | `delivery.parcel.update` | — | `Delivery/Parcels.jsx:31` |
| `router.get` | GET | `'/delivery/parcels'` | `delivery.parcels` | `status`, `...f`, `...over` | `Delivery/Parcels.jsx:33` |
| `router.get` | GET | `'/delivery/parcels'` | `delivery.parcels` | `...f`, `status` | `Delivery/Parcels.jsx:34` |
| `router.get` | GET | `'/delivery/parcels'` | `delivery.parcels` | `status` | `Delivery/Parcels.jsx:54` |
| `router.post` | POST | ``/delivery/${p.id}/force-check`` | `delivery.forceCheck` | — | `Delivery/Parcels.jsx:165` |
| `router.patch` | PATCH | ``/delivery/parcels/${editor.parcel.id}`` | `delivery.parcel.update` | `call_slot`, `call_status` | `Delivery/Parcels.jsx:266` |

### `Delivery/ReadyToShip`

- File: `resources/js/Pages/Delivery/ReadyToShip.jsx` · default export `ReadyToShip`
- Rendered by: `DeliveryController@ready` — `app/Http/Controllers/DeliveryController.php:84` · props expression: `[ 'orders' => $rows, 'methods' => $this->methodOptions($biz), 'unconnectedCouriers' => \App\Models\CourierMethod::unconnectedImplemented($biz), 'search' => $se…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/delivery/ready` | `delivery.ready` | ['auth', 'verified', 'totp'] | shop · delivery · view |

**Props**

- `orders` (server; JSX) — PHP: `$rows`

```
orders: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  date: scalar (string/number/bool/null — see PHP expression)
  customer_name: scalar (string/number/bool/null — see PHP expression)
  customer_phone: scalar (string/number/bool/null — see PHP expression)
  zone: scalar (string/number/bool/null — see PHP expression)
  district: scalar (string/number/bool/null — see PHP expression)
  items_count: scalar (string/number/bool/null — see PHP expression)
  items_label: scalar (string/number/bool/null — see PHP expression)
  cod: scalar (string/number/bool/null — see PHP expression)
  booking_status: scalar (string/number/bool/null — see PHP expression)
  last_error: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  waiting: scalar (string/number/bool/null — see PHP expression)
}
```
- `methods` (server; JSX) — PHP: `$this->methodOptions($biz)`

```
methods: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  class: scalar (string/number/bool/null — see PHP expression)
  booking_mode: scalar (string/number/bool/null — see PHP expression)
  charge: scalar (string/number/bool/null — see PHP expression)
  charge_inside: number
  charge_outside: number
  is_default: scalar (string/number/bool/null — see PHP expression)
  is_preferred: scalar (string/number/bool/null — see PHP expression)
  has_store_id: bool
  stores: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    store_id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    is_default: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `unconnectedCouriers` (server; JSX, default `[]`) — PHP: `\App\Models\CourierMethod::unconnectedImplemented($biz)`

```
unconnectedCouriers: array of scalar/object (row fields not read by name in JSX)
```
- `search` (server; JSX) — PHP: `$search`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/delivery/ready'` | `delivery.ready` | `search` | `Delivery/ReadyToShip.jsx:18` |
| `router.post` | POST | `'/delivery/send-bulk'` | `delivery.sendBulk` | `order_ids`, `method_id` | `Delivery/ReadyToShip.jsx:23` |
| `router.post` | POST | ``/delivery/${o.id}/retry`` | `delivery.retry` | — | `Delivery/ReadyToShip.jsx:69` |

### `Delivery/Scan`

- File: `resources/js/Pages/Delivery/Scan.jsx` · default export `Scan`
- Rendered by: `DeliveryController@scanPage` — `app/Http/Controllers/DeliveryController.php:330` · props expression: `['todayEvents' => $events]`
- Shared props read directly in this file: `auth`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/delivery/scan` | `delivery.scan` | ['auth', 'verified', 'totp'] | shop · delivery · view |

**Props**

- `todayEvents` (server; JSX) — PHP: `$events`

```
todayEvents: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  result: scalar (string/number/bool/null — see PHP expression)
  code: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  at: string
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `fetch` | POST | `'/delivery/scan'` | `delivery.scan.apply` | `code`, `type`, `return_tag`, `all_biz` | `Delivery/Scan.jsx:70` |


## Finance

### `Finance/Accounts`

- File: `resources/js/Pages/Finance/Accounts.jsx` · default export `Accounts`
- Rendered by: `FinanceController@accounts` — `app/Http/Controllers/FinanceController.php:165` · props expression: `[ 'accounts' => $accounts, 'canSee' => $this->fin->canSeeBalances($request->user()), 'categories' => $this->categoriesPayload($biz), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Finance/EntrySheet.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/finance/accounts` | `finance.accounts` | ['auth', 'verified', 'totp'] | shop · finance · view |

**Props**

- `accounts` (server; JSX, default `[]`) — PHP: `$accounts`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: string
  type: scalar (string/number/bool/null — see PHP expression)
  active: bool
  balance: number
  today_in: number
  today_out: number
}
```
- `canSee` (server; JSX) — PHP: `$this->fin->canSeeBalances($request->user())`
- `categories` (server; JSX, default `[]`) — PHP: `$this->categoriesPayload($biz)`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  is_system: bool
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Finance/Accounts.jsx:12` — `name`, `type`, `opening_balance`
- `resources/js/Pages/Finance/Accounts.jsx:13` — `name`, `type`, `active`
- `resources/js/Pages/Finance/EntrySheet.jsx:30` — `kind`, `amount`, `account_id`, `to_account_id`, `category_id`, `note`, `txn_date`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `add.post` | POST | `'/finance/accounts'` | `finance.accounts.store` | `onSuccess` | `Finance/Accounts.jsx:58` |
| `editForm.patch` | PATCH | ``/finance/accounts/${edit.id}`` | `finance.accounts.update` | `onSuccess` | `Finance/Accounts.jsx:75` |
| `form.post` | POST | `'/finance/transactions'` | `finance.transactions.store` | `onSuccess` | `Finance/EntrySheet.jsx:47` |

### `Finance/CashFlow`

- File: `resources/js/Pages/Finance/CashFlow.jsx` · default export `CashFlow`
- Rendered by: `FinanceController@cashflow` — `app/Http/Controllers/FinanceController.php:466` · props expression: `[ 'tab' => $tab, 'days' => $days, 'list' => $list, 'filters' => ['account' => $accountId, 'category' => $categoryId, 'direction' => $direction, 'source' => $so…`
- Page-local partials included in the call tables: `resources/js/Pages/Finance/EntrySheet.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/finance/cash-flow` | `finance.cashflow` | ['auth', 'verified', 'totp'] | shop · finance · view |

**Props**

- `tab` (server; JSX) — PHP: `$tab`
- `days` (server; JSX) — PHP: `$days`

```
days: array of {
  label: scalar (string/number/bool/null — see PHP expression)
  in: scalar (string/number/bool/null — see PHP expression)
  out: scalar (string/number/bool/null — see PHP expression)
  net: scalar (string/number/bool/null — see PHP expression)
}
```
- `list` (server; JSX) — PHP: `$list`

```
list: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  voided: scalar (string/number/bool/null — see PHP expression)
  date: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  is_reversal: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  account: scalar (string/number/bool/null — see PHP expression)
  category: scalar (string/number/bool/null — see PHP expression)
  direction: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
  running: scalar (string/number/bool/null — see PHP expression)
  by: scalar (string/number/bool/null — see PHP expression)
}
```
- `filters` (server; JSX) — PHP: `['account' => $accountId, 'category' => $categoryId, 'direction' => $direction, 'source' => $source]`

```
filters: {
  account: number
  category: number
  direction: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
}
```
- `accounts` (server; JSX) — PHP: `$this->accountsPayload($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  opening: number
  active: bool
  balance: number
}
```
- `categories` (server; JSX) — PHP: `$this->categoriesPayload($biz)`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  is_system: bool
}
```
- `closedThrough` (server) — PHP: `$this->fin->closedThrough($biz)`
- `canSee` (server) — PHP: `$this->fin->canSeeBalances($request->user())`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Finance/EntrySheet.jsx:30` — `kind`, `amount`, `account_id`, `to_account_id`, `category_id`, `note`, `txn_date`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/finance/cash-flow'` | `finance.cashflow` | `...filters`, `...params` | `Finance/CashFlow.jsx:11` |
| `router.post` | POST | ``/finance/transactions/${x.id}/void`` | `finance.transactions.void` | — | `Finance/CashFlow.jsx:12` |
| `router.post` | POST | `'/finance/close-month'` | `finance.closeMonth` | — | `Finance/CashFlow.jsx:45` |
| `form.post` | POST | `'/finance/transactions'` | `finance.transactions.store` | `onSuccess` | `Finance/EntrySheet.jsx:47` |

### `Finance/Dashboard`

- File: `resources/js/Pages/Finance/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `FinanceController@dashboard` — `app/Http/Controllers/FinanceController.php:107` · props expression: `$props`
- Rendered by: `FinanceController@dashboard` — `app/Http/Controllers/FinanceController.php:148` · props expression: `$props`
- Page-local partials included in the call tables: `resources/js/Pages/Finance/EntrySheet.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/finance` | `finance.dashboard` | ['auth', 'verified', 'totp'] | shop · finance · view |

**Props**

- `setupDone` (server; JSX) — PHP: `$setupDone`
- `canSee` (server; JSX) — PHP: `$canSee`
- `period` (server; JSX) — PHP: `$period`
- `accounts` (server; JSX) — PHP: `$canSee ? $accounts : []`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  opening: number
  active: bool
  balance: number
}
```
- `categories` (server; JSX) — PHP: `$this->categoriesPayload($biz)`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  is_system: bool
}
```
- `dailyClosingOn` (server; JSX) — PHP: `(bool) $this->fin->setting($biz, 'daily_closing', false)`
- `closedThrough` (server) — PHP: `$this->fin->closedThrough($biz)`
- `recent` (server) — PHP: `FinanceTransaction::where('business_id', $biz)->with(['account', 'category', 'creator']) ->orderByDesc('txn_date')->orderByDesc('id')->limit(10)->get()->map(fn ($t) => $this->txnRow($t))->all()`

```
recent: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  date_full: string
  note: string
  type: scalar (string/number/bool/null — see PHP expression)
  direction: scalar (string/number/bool/null — see PHP expression)
  amount: number
  account: scalar (string/number/bool/null — see PHP expression)
  account_id: scalar (string/number/bool/null — see PHP expression)
  category: scalar (string/number/bool/null — see PHP expression)
  category_id: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  note_raw: scalar (string/number/bool/null — see PHP expression)
  voided: bool
  is_reversal: bool
  by: scalar (string/number/bool/null — see PHP expression)
}
```
- `figures` (JSX)

```
figures: {
  profit: scalar (string/number/bool/null — see PHP expression)
  expense: scalar (string/number/bool/null — see PHP expression)
  revenue: scalar (string/number/bool/null — see PHP expression)
  otherIncome: scalar (string/number/bool/null — see PHP expression)
  rtoLoss: scalar (string/number/bool/null — see PHP expression)
  productCost: scalar (string/number/bool/null — see PHP expression)
  courierCharges: scalar (string/number/bool/null — see PHP expression)
}
```
- `bridge` (JSX)

```
bridge: {
  still: scalar (string/number/bool/null — see PHP expression)
  estimate: scalar (string/number/bool/null — see PHP expression)
  sales: scalar (string/number/bool/null — see PHP expression)
  charges: scalar (string/number/bool/null — see PHP expression)
  received: scalar (string/number/bool/null — see PHP expression)
}
```
- `dues` (JSX)

```
dues: {
  total: scalar (string/number/bool/null — see PHP expression)
  count: scalar (string/number/bool/null — see PHP expression)
}
```
- `totalCash` (JSX)
- `inventoryValue` (JSX)
- `supplierDue` (JSX)
- `stalePayouts` (JSX)

```
stalePayouts: {
  count: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
}
```
- `cashAccount` (JSX)

```
cashAccount: {
  name: scalar (string/number/bool/null — see PHP expression)
  balance: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `closingToday` (JSX)

```
closingToday: {
  difference: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Finance/Dashboard.jsx:8` — `name`, `type`, `opening_balance`
- `resources/js/Pages/Finance/EntrySheet.jsx:30` — `kind`, `amount`, `account_id`, `to_account_id`, `category_id`, `note`, `txn_date`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/finance/accounts'` | `finance.accounts.store` | `onSuccess` | `Finance/Dashboard.jsx:22` |
| `router.get` | GET | `'/finance'` | `finance.dashboard` | `period` | `Finance/Dashboard.jsx:39` |
| `router.post` | POST | `'/finance/payout-task'` | `finance.payoutTask` | — | `Finance/Dashboard.jsx:97` |
| `router.post` | POST | `'/finance/daily-close'` | `finance.dailyClose` | `account_id`, `counted` | `Finance/Dashboard.jsx:113` |
| `form.post` | POST | `'/finance/transactions'` | `finance.transactions.store` | `onSuccess` | `Finance/EntrySheet.jsx:47` |

### `Finance/IncomeExpense`

- File: `resources/js/Pages/Finance/IncomeExpense.jsx` · default export `IncomeExpense`
- Rendered by: `FinanceController@incomeExpense` — `app/Http/Controllers/FinanceController.php:360` · props expression: `[ 'tab' => $tab, 'categoryFilter' => $catFilter ? (int) $catFilter : null, 'byCategory' => $byCategory, 'list' => $list, 'listTotal' => $listTotal, 'listPage' …`
- Page-local partials included in the call tables: `resources/js/Pages/Finance/EntrySheet.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/finance/income-expense` | `finance.ie` | ['auth', 'verified', 'totp'] | shop · finance · view |

**Props**

- `tab` (server; JSX) — PHP: `$tab`
- `categoryFilter` (server; JSX) — PHP: `$catFilter ? (int) $catFilter : null`

```
categoryFilter: {
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `byCategory` (server; JSX) — PHP: `$byCategory`

```
byCategory: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  income: number
  expense: number
}
```
- `list` (server; JSX) — PHP: `$list`

```
list: Laravel paginator {current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}
  data[] row: {
    id: scalar (string/number/bool/null — see PHP expression)
    voided: scalar (string/number/bool/null — see PHP expression)
    date: scalar (string/number/bool/null — see PHP expression)
    note: scalar (string/number/bool/null — see PHP expression)
    source: scalar (string/number/bool/null — see PHP expression)
    category: scalar (string/number/bool/null — see PHP expression)
    account: scalar (string/number/bool/null — see PHP expression)
    direction: scalar (string/number/bool/null — see PHP expression)
    amount: scalar (string/number/bool/null — see PHP expression)
    is_reversal: scalar (string/number/bool/null — see PHP expression)
  }
```
- `listTotal` (server; JSX) — PHP: `$listTotal`
- `listPage` (server; JSX) — PHP: `[ 'current_page' => $listPage->currentPage(), 'last_page' => $listPage->lastPage(), 'total' => $listPage->total(), ]`

```
listPage: {
  current_page: number
  last_page: number
  total: number
}
```
- `totalIncome` (server; JSX) — PHP: `round((float) (clone $base)->where('type', 'income')->sum('amount'), 2)`
- `totalExpense` (server; JSX) — PHP: `round((float) (clone $base)->where('type', 'expense')->sum('amount'), 2)`
- `accounts` (server; JSX) — PHP: `$this->accountsPayload($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  opening: number
  active: bool
  balance: number
}
```
- `categories` (server; JSX) — PHP: `$this->categoriesPayload($biz)`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  is_system: bool
}
```
- `canSee` (server) — PHP: `$this->fin->canSeeBalances($request->user())`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Finance/IncomeExpense.jsx:12` — `name`, `kind`
- `resources/js/Pages/Finance/IncomeExpense.jsx:14` — `name`
- `resources/js/Pages/Finance/IncomeExpense.jsx:16` — `amount`, `txn_date`, `category_id`, `note`
- `resources/js/Pages/Finance/EntrySheet.jsx:30` — `kind`, `amount`, `account_id`, `to_account_id`, `category_id`, `note`, `txn_date`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/finance/income-expense'` | `finance.ie` | — | `Finance/IncomeExpense.jsx:22` |
| `router.post` | POST | ``/finance/transactions/${x.id}/void`` | `finance.transactions.void` | — | `Finance/IncomeExpense.jsx:25` |
| `txnForm.patch` | PATCH | ``/finance/transactions/${editTxn.id}`` | `finance.transactions.update` | `preserveScroll`, `onSuccess` | `Finance/IncomeExpense.jsx:92` |
| `router.delete` | DELETE | ``/finance/categories/${c.id}`` | `finance.categories.delete` | — | `Finance/IncomeExpense.jsx:123` |
| `editForm.patch` | PATCH | ``/finance/categories/${editCat.id}`` | `finance.categories.update` | `onSuccess` | `Finance/IncomeExpense.jsx:130` |
| `catForm.post` | POST | `'/finance/categories'` | `finance.categories.store` | `onSuccess` | `Finance/IncomeExpense.jsx:138` |
| `form.post` | POST | `'/finance/transactions'` | `finance.transactions.store` | `onSuccess` | `Finance/EntrySheet.jsx:47` |


## Hrm

### `Hrm/Attendance`

- File: `resources/js/Pages/Hrm/Attendance.jsx` · default export `Attendance`
- Rendered by: `HrmController@attendance` — `app/Http/Controllers/HrmController.php:172` · props expression: `[ 'tab' => $tab, 'can_checkin' => $user->role !== 'admin', 'my_record' => $myRecord, 'today' => $this->todayRows($biz), 'pending_leaves' => $this->pendingLeave…`
- Page-local partials included in the call tables: `resources/js/Pages/Hrm/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/hrm/attendance` | `hrm.attendance` | ['auth', 'verified', 'totp'] | shop · hrm · view · selfService |

**Props**

- `tab` (server; JSX) — PHP: `$tab`
- `can_checkin` (server; JSX) — PHP: `$user->role !== 'admin'`
- `my_record` (server; JSX) — PHP: `$myRecord`

```
my_record: {
  check_in: string
  check_out: string
  break_minutes: number
  on_break: bool
  work_minutes: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `today` (server; JSX) — PHP: `$this->todayRows($biz)`

```
today: array of {
  user_id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  department: scalar (string/number/bool/null — see PHP expression)
  shift: scalar (string/number/bool/null — see PHP expression)
  check_in: string
  check_out: string
  status_key: scalar (string/number/bool/null — see PHP expression)
  status_label: scalar (string/number/bool/null — see PHP expression)
  late_minutes: number
  in_grace: bool
}
```
- `pending_leaves` (server; JSX) — PHP: `$this->pendingLeaves($biz)`

```
pending_leaves: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  from: string
  to: string
  days: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
}
```
- `my_leaves` (server; JSX) — PHP: `LeaveRequest::where('business_id', $biz)->where('user_id', $user->id) ->latest()->limit(10)->get() ->map(fn (LeaveRequest $l) => [ 'id' => $l->id, 'from' => $l->from_date->format('d M'), 'to' => $l->to_date->format('d M'), 'days' => $l->da…`

```
my_leaves: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  from: string
  to: string
  days: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `report` (server; JSX) — PHP: `$report`

```
report: {
  month: scalar (string/number/bool/null — see PHP expression)
  working_days: scalar (string/number/bool/null — see PHP expression)
  rows: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    present: scalar (string/number/bool/null — see PHP expression)
    late: scalar (string/number/bool/null — see PHP expression)
    leave: scalar (string/number/bool/null — see PHP expression)
    absent: scalar (string/number/bool/null — see PHP expression)
    hours: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `shifts` (server; JSX) — PHP: `$shifts`

```
shifts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `staff_options` (server; JSX) — PHP: `User::where('business_id', $biz)->where('staff_active', true)->orderBy('name') ->get(['id', 'name'])->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name])->all()`

```
staff_options: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `can_manage` (server; JSX) — PHP: `$this->canManage($request)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Hrm/Attendance.jsx:56` — `from_date`, `to_date`, `reason`
- `resources/js/Pages/Hrm/Attendance.jsx:115` — `name`, `start_time`, `end_time`
- `resources/js/Pages/Hrm/Attendance.jsx:116` — `member_ids`
- `resources/js/Pages/Hrm/Attendance.jsx:169` — `name`, `start_time`, `end_time`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `url` | — | — | `Hrm/Attendance.jsx:16` |
| `form.post` | POST | `'/hrm/leaves'` | `hrm.leaves.apply` | `preserveScroll`, `onSuccess` | `Hrm/Attendance.jsx:65` |
| `router.get` | GET | `'/hrm/attendance'` | `hrm.attendance` | `tab`, `month` | `Hrm/Attendance.jsx:96` |
| `router.delete` | DELETE | ``/hrm/shifts/${shift.id}`` | `hrm.shifts.destroy` | `preserveScroll` | `Hrm/Attendance.jsx:123` |
| `form.patch` | PATCH | ``/hrm/shifts/${shift.id}`` | `hrm.shifts.update` | `preserveScroll`, `onSuccess` | `Hrm/Attendance.jsx:141` |
| `assign.post` | POST | ``/hrm/shifts/${shift.id}/assign`` | `hrm.shifts.assign` | `preserveScroll`, `onSuccess` | `Hrm/Attendance.jsx:152` |
| `form.post` | POST | `'/hrm/shifts'` | `hrm.shifts.store` | `preserveScroll`, `onSuccess` | `Hrm/Attendance.jsx:176` |
| `useForm.post` | POST | `'/hrm/attendance/check-in'` | `hrm.checkin` | — | `Hrm/Attendance.jsx:25` |
| `useForm.post` | POST | `'/hrm/attendance/break'` | `hrm.break` | — | `Hrm/Attendance.jsx:42` |
| `useForm.post` | POST | `'/hrm/attendance/check-out'` | `hrm.checkout` | — | `Hrm/Attendance.jsx:45` |
| `router.post` | POST | ``/hrm/leaves/${id}/decide`` | `hrm.leaves.decide` | `decision` | `Hrm/parts.jsx:41` |

### `Hrm/Dashboard`

- File: `resources/js/Pages/Hrm/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `HrmController@dashboard` — `app/Http/Controllers/HrmController.php:114` · props expression: `[ 'stats' => [ 'total' => count($rows), 'present' => collect($rows)->whereIn('status_key', ['present', 'late', 'grace'])->count(), 'leave' => collect($rows)->w…`
- Page-local partials included in the call tables: `resources/js/Pages/Hrm/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/hrm` | `hrm.dashboard` | ['auth', 'verified', 'totp'] | shop · hrm · view |

**Props**

- `stats` (server; JSX) — PHP: `[ 'total' => count($rows), 'present' => collect($rows)->whereIn('status_key', ['present', 'late', 'grace'])->count(), 'leave' => collect($rows)->where('status_key', 'leave')->count(), 'late' => collect($rows)->where('status_key', 'late')->…`

```
stats: {
  total: number
  present: number
  leave: number
  late: number
}
```
- `today` (server; JSX) — PHP: `$rows`

```
today: array of {
  user_id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  department: scalar (string/number/bool/null — see PHP expression)
  shift: scalar (string/number/bool/null — see PHP expression)
  check_in: string
  check_out: string
  status_key: scalar (string/number/bool/null — see PHP expression)
  status_label: scalar (string/number/bool/null — see PHP expression)
  late_minutes: number
  in_grace: bool
}
```
- `pending_leaves` (server; JSX) — PHP: `$this->pendingLeaves($biz)`

```
pending_leaves: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  from: string
  to: string
  days: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
}
```
- `can_manage` (server; JSX) — PHP: `$this->canManage($request)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/hrm/leaves/${id}/decide`` | `hrm.leaves.decide` | `decision` | `Hrm/parts.jsx:41` |

### `Hrm/Departments`

- File: `resources/js/Pages/Hrm/Departments.jsx` · default export `Departments`
- Rendered by: `HrmController@departments` — `app/Http/Controllers/HrmController.php:313` · props expression: `[ 'departments' => Department::where('business_id', $biz)->with(['head', 'members'])->orderBy('name')->get() ->map(fn (Department $d) => [ 'id' => $d->id, 'nam…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/hrm/departments` | `hrm.departments` | ['auth', 'verified', 'totp'] | shop · hrm · view |

**Props**

- `departments` (server; JSX) — PHP: `Department::where('business_id', $biz)->with(['head', 'members'])->orderBy('name')->get() ->map(fn (Department $d) => [ 'id' => $d->id, 'name' => $d->name, 'head' => $d->head ? ['id' => $d->head->id, 'name' => $d->head->name] : null, 'memb…`

```
departments: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  head: {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
  }
  members: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `sops` (server; JSX) — PHP: `Sop::where('business_id', $biz)->with('department')->orderBy('title')->get() ->map(fn (Sop $s) => [ 'id' => $s->id, 'title' => $s->title, 'department_id' => $s->department_id, 'department_name' => $s->department?->name, 'steps' => $s->step…`

```
sops: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  title: scalar (string/number/bool/null — see PHP expression)
  department_id: scalar (string/number/bool/null — see PHP expression)
  department_name: scalar (string/number/bool/null — see PHP expression)
  steps: scalar (string/number/bool/null — see PHP expression)
}
```
- `staff_options` (server; JSX) — PHP: `User::where('business_id', $biz)->where('staff_active', true)->orderBy('name') ->get(['id', 'name'])->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name])->all()`

```
staff_options: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `can_manage` (server; JSX) — PHP: `$this->canManage($request)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Hrm/Departments.jsx:25` — `name`, `head_user_id`, `member_ids`
- `resources/js/Pages/Hrm/Departments.jsx:72` — `title`, `department_id`, `steps_text`
- `resources/js/Pages/Hrm/Departments.jsx:117` — `name`, `head_user_id`, `member_ids`
- `resources/js/Pages/Hrm/Departments.jsx:118` — `title`, `department_id`, `steps_text`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.delete` | DELETE | ``/hrm/departments/${dept.id}`` | `hrm.departments.destroy` | `preserveScroll` | `Hrm/Departments.jsx:30` |
| `form.patch` | PATCH | ``/hrm/departments/${dept.id}`` | `hrm.departments.update` | `preserveScroll`, `onSuccess` | `Hrm/Departments.jsx:49` |
| `router.delete` | DELETE | ``/hrm/sops/${sop.id}`` | `hrm.sops.destroy` | `preserveScroll` | `Hrm/Departments.jsx:77` |
| `form.patch` | PATCH | ``/hrm/sops/${sop.id}`` | `hrm.sops.update` | `preserveScroll`, `onSuccess` | `Hrm/Departments.jsx:95` |
| `deptForm.post` | POST | `'/hrm/departments'` | `hrm.departments.store` | `preserveScroll`, `onSuccess` | `Hrm/Departments.jsx:133` |
| `sopForm.post` | POST | `'/hrm/sops'` | `hrm.sops.store` | `preserveScroll`, `onSuccess` | `Hrm/Departments.jsx:160` |

### `Hrm/Payroll`

- File: `resources/js/Pages/Hrm/Payroll.jsx` · default export `Payroll`
- Rendered by: `PayrollController@index` — `app/Http/Controllers/PayrollController.php:53` · props expression: `[ 'month' => $month, 'run' => $run ? [ 'id' => $run->id, 'status' => $run->status, 'total' => (float) $run->total, 'items' => $run->items->map(fn (PayrollItem …`
- Page-local partials included in the call tables: `resources/js/Pages/Hrm/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/hrm/payroll` | `hrm.payroll` | ['auth', 'verified', 'totp'] | shop · hrm · view |

**Props**

- `month` (server; JSX) — PHP: `$month`
- `run` (server; JSX) — PHP: `$run ? [ 'id' => $run->id, 'status' => $run->status, 'total' => (float) $run->total, 'items' => $run->items->map(fn (PayrollItem $i) => [ 'id' => $i->id, 'name' => $i->user?->name, 'basic' => (float) $i->basic, 'working_days' => (int) $i->…`

```
run: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  total: number
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    basic: number
    working_days: number
    absent_days: number
    absent_cut: number
    advance_cut: number
    other_adjust: number
    net: number
  }
}
```
- `runs` (server; JSX) — PHP: `PayrollRun::where('business_id', $biz)->orderByDesc('month')->limit(12)->get() ->map(fn (PayrollRun $r) => ['month' => $r->month, 'total' => (float) $r->total, 'status' => $r->status])->all()`

```
runs: array of {
  month: scalar (string/number/bool/null — see PHP expression)
  total: number
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `accounts` (server; JSX) — PHP: `FinanceAccount::where('business_id', $biz)->orderBy('name')->get() ->map(fn (FinanceAccount $a) => ['id' => $a->id, 'name' => $a->name])->all()`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `can_manage` (server; JSX) — PHP: `$this->canManage($request)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Hrm/Payroll.jsx:10` — `advance_cut`, `other_adjust`
- `resources/js/Pages/Hrm/Payroll.jsx:64` — `month`
- `resources/js/Pages/Hrm/Payroll.jsx:65` — `account_id`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.patch` | PATCH | ``/hrm/payroll/items/${item.id}`` | `hrm.payroll.items.update` | `preserveScroll` | `Hrm/Payroll.jsx:31` |
| `pay.post` | POST | ``/hrm/payroll/${run.id}/pay`` | `hrm.payroll.pay` | `preserveScroll` | `Hrm/Payroll.jsx:69` |
| `router.post` | POST | `'/hrm/payroll/build'` | `hrm.payroll.build` | `month` | `Hrm/Payroll.jsx:82` |
| `router.get` | GET | `'/hrm/payroll'` | `hrm.payroll` | `month` | `Hrm/Payroll.jsx:85` |
| `router.get` | GET | `'/hrm/payroll'` | `hrm.payroll` | `month` | `Hrm/Payroll.jsx:92` |
| `router.post` | POST | ``/hrm/leaves/${id}/decide`` | `hrm.leaves.decide` | `decision` | `Hrm/parts.jsx:41` |

### `Hrm/Settings`

- File: `resources/js/Pages/Hrm/Settings.jsx` · default export `Settings`
- Rendered by: `HrmController@settings` — `app/Http/Controllers/HrmController.php:523` · props expression: `[ 'settings' => [ 'late_grace' => (int) $this->att->setting($biz, 'late_grace', 15), 'max_break' => (int) $this->att->setting($biz, 'max_break', 60), 'weekly_o…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/hrm/settings` | `hrm.settings` | ['auth', 'verified', 'totp'] | shop · hrm · view |

**Props**

- `settings` (server; JSX) — PHP: `[ 'late_grace' => (int) $this->att->setting($biz, 'late_grace', 15), 'max_break' => (int) $this->att->setting($biz, 'max_break', 60), 'weekly_off' => (string) $this->att->setting($biz, 'weekly_off', 'Friday'), 'require_checkin' => (bool) $…`

```
settings: {
  late_grace: number
  max_break: number
  weekly_off: string
  require_checkin: bool
  auto_checkout: bool
  payroll_enabled: bool
}
```
- `holidays` (server; JSX) — PHP: `Holiday::where('business_id', $biz)->orderBy('date')->get() ->map(fn (Holiday $h) => ['id' => $h->id, 'date' => $h->date->toDateString(), 'name' => $h->name])->all()`

```
holidays: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `can_manage` (server; JSX) — PHP: `$this->adminOnly($request)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Hrm/Settings.jsx:9` — `late_grace`, `max_break`, `weekly_off`, `require_checkin`, `auto_checkout`, `payroll_enabled`
- `resources/js/Pages/Hrm/Settings.jsx:17` — `date`, `name`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.delete` | DELETE | ``/hrm/holidays/${id}`` | `hrm.holidays.destroy` | `preserveScroll` | `Hrm/Settings.jsx:18` |
| `form.post` | POST | `'/hrm/settings'` | `hrm.settings.update` | `preserveScroll` | `Hrm/Settings.jsx:29` |
| `hol.post` | POST | `'/hrm/holidays'` | `hrm.holidays.store` | `preserveScroll`, `onSuccess` | `Hrm/Settings.jsx:88` |


## Inventory

### `Inventory/AddProduct`

- File: `resources/js/Pages/Inventory/AddProduct.jsx` · default export `AddProduct`
- Rendered by: `InventoryController@createProduct` — `app/Http/Controllers/InventoryController.php:251` · props expression: `[ 'categories' => ProductCategory::where('business_id', $biz)->orderBy('name')->get(), 'brands' => ProductBrand::where('business_id', $biz)->orderBy('name')->g…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/products/create` | `inventory.products.create` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `categories` (server; JSX) — PHP: `ProductCategory::where('business_id', $biz)->orderBy('name')->get()`

```
categories: array of scalar/object (row fields not read by name in JSX)
```
- `brands` (server; JSX) — PHP: `ProductBrand::where('business_id', $biz)->orderBy('name')->get()`

```
brands: array of scalar/object (row fields not read by name in JSX)
```
- `allProducts` (server; JSX, default `[]`) — PHP: `Product::where('business_id', $biz)->orderBy('name')->get(['id', 'name', 'sku']) ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'sku' => $p->sku, 'has_variants' => in_array($p->id, $variantProductIds, true)])`

```
allProducts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
}
```
- `businessName` (server; JSX) — PHP: `$request->user()->business?->name`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Inventory/AddProduct.jsx:7` — `name`, `sku`, `barcode`, `price`, `cost`, `original_price`, `offer_price`, `offer_starts_at`, `offer_ends_at`, `aliases`, `max_discount_pct`, `stock_qty`, `alert_qty`, `manage_stock`, `featured`, `is_active`, `type`, `category_id`, `brand_id`, `weight`, `weight_unit`, `short_description`, `long_description`, `shipping_note`, `admin_note`, `warranty_policy`, `warranty_coverage`, `gallery`, `image`, `mode`, `variants`, `components`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.post` | POST | `'/inventory/products'` | `inventory.products.store` | — | `Inventory/AddProduct.jsx:18` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |

### `Inventory/Branches`

- File: `resources/js/Pages/Inventory/Branches.jsx` · default export `Branches`
- Rendered by: `InventoryOpsController@branches` — `app/Http/Controllers/InventoryOpsController.php:233` · props expression: `[ 'branches' => $branches, 'stats' => [ 'branches' => $branches->count(), 'stores' => $branches->where('type', 'store')->count(), 'warehouses' => $branches->wh…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/branches` | `inventory.branches` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `branches` (server; JSX) — PHP: `$branches`

```
branches: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  products_count: scalar (string/number/bool/null — see PHP expression)
  total_qty: scalar (string/number/bool/null — see PHP expression)
  is_active: scalar (string/number/bool/null — see PHP expression)
}
```
- `stats` (server; JSX) — PHP: `[ 'branches' => $branches->count(), 'stores' => $branches->where('type', 'store')->count(), 'warehouses' => $branches->where('type', 'warehouse')->count(), 'central' => $branches->where('type', 'central')->count(), ]`

```
stats: {
  branches: number
  stores: number
  warehouses: number
  central: number
}
```
- `branchStockEnabled` (server; JSX) — PHP: `$branchStockEnabled`
- `cartonsEnabled` (server; JSX) — PHP: `(bool) $this->settings->bizGet($biz, "inventory.{$biz}.warehouse_cartons", 'inventory.warehouse_cartons', false)`
- `transfers` (server; JSX) — PHP: `$transfers`

```
transfers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  from_branch_id: scalar (string/number/bool/null — see PHP expression)
  to_branch_id: scalar (string/number/bool/null — see PHP expression)
  product_id: scalar (string/number/bool/null — see PHP expression)
  qty: scalar (string/number/bool/null — see PHP expression)
  cartons: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  created_at: string
}
```
- `products` (server; JSX) — PHP: `Product::where('business_id', $biz)->orderBy('name')->get(['id', 'name', 'sku', 'stock_qty'])`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/inventory/branches/toggle-stock'` | `inventory.branches.toggleStock` | — | `Inventory/Branches.jsx:62` |
| `router.patch` | PATCH | ``/inventory/branches/${b.id}`` | `inventory.branches.update` | `name`, `type`, `address`, `phone`, `is_active` | `Inventory/Branches.jsx:80` |
| `router.patch` | PATCH | ``/inventory/branches/${b.id}`` | `inventory.branches.update` | `name`, `type`, `address`, `phone`, `is_active` | `Inventory/Branches.jsx:81` |
| `router.delete` | DELETE | ``/inventory/branches/${b.id}`` | `inventory.branches.destroy` | `preserveScroll` | `Inventory/Branches.jsx:82` |
| `router.patch` | PATCH | ``/inventory/branches/${branch.id}`` | `inventory.branches.update` | `<form>` | `Inventory/Branches.jsx:106` |
| `router.post` | POST | `'/inventory/branches'` | `inventory.branches.store` | `<form>` | `Inventory/Branches.jsx:107` |
| `router.post` | POST | `'/inventory/transfers'` | `inventory.transfers.store` | `<form>` | `Inventory/Branches.jsx:140` |
| `router.patch` | PATCH | ``/inventory/transfers/${tr.id}`` | `inventory.transfers.update` | `status` | `Inventory/Branches.jsx:206` |
| `router.patch` | PATCH | ``/inventory/transfers/${tr.id}`` | `inventory.transfers.update` | `status` | `Inventory/Branches.jsx:207` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |

### `Inventory/Dashboard`

- File: `resources/js/Pages/Inventory/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `InventoryController@dashboard` — `app/Http/Controllers/InventoryController.php:162` · props expression: `[ 'health' => [ 'total' => $products->count(), 'healthy' => $healthy->count(), 'low' => $low->count(), 'out' => $out->count(), 'negative' => $negative->count()…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/dashboard` | `inventory.dashboard` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `health` (server; JSX) — PHP: `[ 'total' => $products->count(), 'healthy' => $healthy->count(), 'low' => $low->count(), 'out' => $out->count(), 'negative' => $negative->count(), ]`

```
health: {
  total: number
  healthy: number
  low: number
  out: number
  negative: number
}
```
- `movement` (server; JSX) — PHP: `[ 'sold' => (int) $sold, 'purchased' => (int) $purchased, 'returns' => (int) $returns, 'net' => (int) ($purchased + $returns - $sold), 'count' => (int) $moveCount, ]`

```
movement: {
  sold: number
  purchased: number
  returns: number
  net: number
  count: number
}
```
- `attention` (server; JSX) — PHP: `$attention`

```
attention: array of {
  text: scalar (string/number/bool/null — see PHP expression)
  product_id: scalar (string/number/bool/null — see PHP expression)
}
```
- `lowStock` (server; JSX) — PHP: `$low->map(fn ($p) => $this->productRow($p))->values()`

```
lowStock: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  barcode: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
  original_price: scalar (string/number/bool/null — see PHP expression)
  offer_price: scalar (string/number/bool/null — see PHP expression)
  offer_starts_at: string
  offer_ends_at: string
  aliases: scalar (string/number/bool/null — see PHP expression)
  max_discount_pct: scalar (string/number/bool/null — see PHP expression)
  ai_score: scalar (string/number/bool/null — see PHP expression)
  ai_missing: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  reserved_qty: number
  available: number
  has_variants: bool
  is_active: bool
  manage_stock: bool
  alert_qty: scalar (string/number/bool/null — see PHP expression)
  featured: bool
  type: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
  gallery: scalar (string/number/bool/null — see PHP expression)
  category_id: scalar (string/number/bool/null — see PHP expression)
  brand_id: scalar (string/number/bool/null — see PHP expression)
  weight: scalar (string/number/bool/null — see PHP expression)
  weight_unit: scalar (string/number/bool/null — see PHP expression)
  short_description: scalar (string/number/bool/null — see PHP expression)
  long_description: scalar (string/number/bool/null — see PHP expression)
  shipping_note: scalar (string/number/bool/null — see PHP expression)
  admin_note: scalar (string/number/bool/null — see PHP expression)
  warranty_policy: scalar (string/number/bool/null — see PHP expression)
  warranty_coverage: scalar (string/number/bool/null — see PHP expression)
}
```
- `outStock` (server; JSX) — PHP: `$out->map(fn ($p) => $this->productRow($p))->values()`

```
outStock: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  barcode: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
  original_price: scalar (string/number/bool/null — see PHP expression)
  offer_price: scalar (string/number/bool/null — see PHP expression)
  offer_starts_at: string
  offer_ends_at: string
  aliases: scalar (string/number/bool/null — see PHP expression)
  max_discount_pct: scalar (string/number/bool/null — see PHP expression)
  ai_score: scalar (string/number/bool/null — see PHP expression)
  ai_missing: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  reserved_qty: number
  available: number
  has_variants: bool
  is_active: bool
  manage_stock: bool
  alert_qty: scalar (string/number/bool/null — see PHP expression)
  featured: bool
  type: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
  gallery: scalar (string/number/bool/null — see PHP expression)
  category_id: scalar (string/number/bool/null — see PHP expression)
  brand_id: scalar (string/number/bool/null — see PHP expression)
  weight: scalar (string/number/bool/null — see PHP expression)
  weight_unit: scalar (string/number/bool/null — see PHP expression)
  short_description: scalar (string/number/bool/null — see PHP expression)
  long_description: scalar (string/number/bool/null — see PHP expression)
  shipping_note: scalar (string/number/bool/null — see PHP expression)
  admin_note: scalar (string/number/bool/null — see PHP expression)
  warranty_policy: scalar (string/number/bool/null — see PHP expression)
  warranty_coverage: scalar (string/number/bool/null — see PHP expression)
}
```
- `allProducts` (server; JSX) — PHP: `$products->map(fn ($p) => $this->productRow($p))->values()`

```
allProducts: array of {
  sku: string
  name: string
  id: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  available: scalar (string/number/bool/null — see PHP expression)
  alert_qty: scalar (string/number/bool/null — see PHP expression)
  category_id: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
}
```
- `restock` (server; JSX) — PHP: `$restock`

```
restock: array of {
  suggested: scalar (string/number/bool/null — see PHP expression)
  speed: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  available: scalar (string/number/bool/null — see PHP expression)
  alert_qty: scalar (string/number/bool/null — see PHP expression)
  sold_30d: scalar (string/number/bool/null — see PHP expression)
}
```
- `branches` (server; JSX) — PHP: `$branches`

```
branches: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `branchStock` (server; JSX) — PHP: `$branchStock`

```
branchStock: array of {
  product_id: scalar (string/number/bool/null — see PHP expression)
  qty: scalar (string/number/bool/null — see PHP expression)
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `branchStockEnabled` (server) — PHP: `(bool) $this->settings->bizGet($biz, "inventory.{$biz}.branch_stock_enabled", 'inventory.branch_stock_enabled', false)`
- `categories` (server; JSX) — PHP: `ProductCategory::where('business_id', $biz)->orderBy('name')->get(['id', 'name'])`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/inventory/products/import'` | `inventory.products.import` | `file` | `Inventory/Dashboard.jsx:126` |
| `router.reload` | RELOAD | `{ preserveScroll: true }` | — | — | `Inventory/Dashboard.jsx:128` |
| `router.reload` | RELOAD | `{ preserveScroll: true }` | — | — | `Inventory/Dashboard.jsx:198` |
| `router.post` | POST | `'/inventory/reconcile'` | `inventory.reconcile` | `counts` | `Inventory/Dashboard.jsx:243` |
| `router.patch` | PATCH | ``/inventory/products/${product.id}`` | `inventory.products.update` | `...form`, `manage_stock`, `featured`, `is_active`, `type` | `Inventory/Dashboard.jsx:288` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |

### `Inventory/Ledger`

- File: `resources/js/Pages/Inventory/Ledger.jsx` · default export `Ledger`
- Rendered by: `InventoryOpsController@ledger` — `app/Http/Controllers/InventoryOpsController.php:104` · props expression: `[ 'rows' => $rows->through(fn ($r) => [ 'id' => $r->id, 'created_at' => DhakaTime::fmt($r->created_at, 'd M Y, h:i A'), 'product' => $r->product ? ['name' => $…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/ledger` | `inventory.ledger` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `rows` (server; JSX) — PHP: `$rows->through(fn ($r) => [ 'id' => $r->id, 'created_at' => DhakaTime::fmt($r->created_at, 'd M Y, h:i A'), 'product' => $r->product ? ['name' => $r->product->name, 'sku' => $r->product->sku, 'image' => $r->product->image] : null, 'type' =…`

```
rows: Laravel paginator {current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}
  data[] row: {
    id: scalar (string/number/bool/null — see PHP expression)
    created_at: scalar (string/number/bool/null — see PHP expression)
    product: {
      image: string
      name: scalar (string/number/bool/null — see PHP expression)
      sku: scalar (string/number/bool/null — see PHP expression)
    }
    type: scalar (string/number/bool/null — see PHP expression)
    direction: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
    prev_stock: scalar (string/number/bool/null — see PHP expression)
    new_stock: scalar (string/number/bool/null — see PHP expression)
    unit_cost: scalar (string/number/bool/null — see PHP expression)
    value_impact: scalar (string/number/bool/null — see PHP expression)
    reference: scalar (string/number/bool/null — see PHP expression)
    branch: scalar (string/number/bool/null — see PHP expression)
    updated_by: scalar (string/number/bool/null — see PHP expression)
    reason: scalar (string/number/bool/null — see PHP expression)
    note: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
  }
```
- `cards` (server; JSX) — PHP: `[ 'opening' => $closing - ((int) $inQty - (int) $outQty), 'stock_in' => (int) $inQty, 'stock_out' => (int) $salesOutQty, 'closing' => $closing, 'adjustment' => (int) $adjNet, 'damage' => (int) $damageQty, ]`

```
cards: {
  opening: scalar (string/number/bool/null — see PHP expression)
  stock_in: number
  stock_out: number
  closing: number
  adjustment: number
  damage: number
}
```
- `rail` (server; JSX) — PHP: `[ 'total_movements' => (clone $all)->count(), 'manual_today' => (clone $all)->whereIn('type', ['adjust_in', 'adjust_out']) ->whereNotIn('reason', ['Initial Stock', 'Import']) ->whereBetween('created_at', DhakaTime::dayBoundsUtc(DhakaTime::…`

```
rail: {
  total_movements: number
  manual_today: number
  accuracy: array of scalar/object (row fields not read by name in JSX)
}
```
- `findings` (server; JSX) — PHP: `$findings`

```
findings: array of {
  kind: scalar (string/number/bool/null — see PHP expression)
  product: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  text: scalar (string/number/bool/null — see PHP expression)
}
```
- `products` (server; JSX) — PHP: `Product::where('business_id', $biz)->orderBy('name')->get(['id', 'name', 'sku', 'stock_qty'])`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
}
```
- `insights` (server; JSX) — PHP: `[ 'low_stock' => Product::where('business_id', $biz)->get()->filter(fn ($p) => $p->available() > 0 && $p->available() <= $p->alert_qty)->count(), 'stockout_risk' => Product::where('business_id', $biz)->get()->filter(fn ($p) => $p->availabl…`

```
insights: {
  low_stock: number
  stockout_risk: number
  fast_moving: number
  high_adjustments: number
}
```
- `filters` (server; JSX) — PHP: `$request->only(['search', 'type', 'direction', 'from', 'to'])`

```
filters: {
  search: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  direction: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/inventory/ledger'` | `inventory.ledger` | `search`, `type`, `direction`, `...extra` | `Inventory/Ledger.jsx:19` |
| `router.visit` | GET(visit) | `'/inventory/dashboard'` | `inventory.dashboard` | — | `Inventory/Ledger.jsx:59` |
| `router.get` | GET | `rows.prev_page_url` | — | — | `Inventory/Ledger.jsx:144` |
| `router.get` | GET | `rows.next_page_url` | — | — | `Inventory/Ledger.jsx:145` |
| `router.reload` | RELOAD | `{ preserveScroll: true }` | — | — | `Inventory/Ledger.jsx:155` |
| `router.post` | POST | ``/inventory/products/${productId}/adjust`` | `inventory.products.adjust` | `delta`, `reason`, `note` | `Inventory/Ledger.jsx:197` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |

### `Inventory/Products`

- File: `resources/js/Pages/Inventory/Products.jsx` · default export `Products`
- Rendered by: `InventoryController@products` — `app/Http/Controllers/InventoryController.php:213` · props expression: `[ 'products' => $products->through(fn ($p) => $this->productRow($p)), // Header totals describe the ACTIVE catalogue - the same set // the order/purchase picke…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`
- Shared props read directly in this file: `auth`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/products` | `inventory.products` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `products` (server; JSX) — PHP: `$products->through(fn ($p) => $this->productRow($p))`

```
products: Laravel paginator {current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}
  data[] row: {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
  }
```
- `summary` (server; JSX) — PHP: `[ 'products' => $all->where('is_active', true)->count(), 'categories' => $categories->count(), 'total_stock' => (int) $all->where('is_active', true)->sum('stock_qty'), 'est_value' => $all->where('is_active', true)->sum(fn ($p) => $p->stock…`

```
summary: {
  products: number
  categories: number
  total_stock: number
  est_value: array of scalar/object (row fields not read by name in JSX)
  sell_value: array of scalar/object (row fields not read by name in JSX)
  cost_value: array of scalar/object (row fields not read by name in JSX)
  out_of_stock: number
}
```
- `inactive` (server; JSX) — PHP: `$all->where('is_active', false)->map(fn ($p) => $this->productRow($p))->values()`

```
inactive: array of scalar/object (row fields not read by name in JSX)
```
- `combos` (server; JSX) — PHP: `$combos`

```
combos: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  available: scalar (string/number/bool/null — see PHP expression)
  components: array of {
    product_id: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `wraps` (server; JSX) — PHP: `$all->where('type', 'wrap')->map(fn ($p) => $this->productRow($p))->values()`

```
wraps: array of {
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `variants` (server; JSX) — PHP: `$variants`

```
variants: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  reserved_qty: scalar (string/number/bool/null — see PHP expression)
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `categories` (server; JSX) — PHP: `$categories`

```
categories: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `brands` (server; JSX) — PHP: `$brands`

```
brands: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
}
```
- `allProducts` (server; JSX, default `[]`) — PHP: `$all->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'sku' => $p->sku, 'has_variants' => $variants->has($p->id)])->values()`

```
allProducts: array of scalar/object (row fields not read by name in JSX)
```
- `filters` (server; JSX) — PHP: `['search' => $request->query('search', '')]`

```
filters: {
  search: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Inventory/Products.jsx:487` — `_method`, `name`, `sku`, `barcode`, `price`, `cost`, `original_price`, `offer_price`, `offer_starts_at`, `offer_ends_at`, `aliases`, `max_discount_pct`, `stock_qty`, `alert_qty`, `manage_stock`, `featured`, `is_active`, `type`, `category_id`, `brand_id`, `weight`, `weight_unit`, `short_description`, `long_description`, `shipping_note`, `admin_note`, `warranty_policy`, `warranty_coverage`, `gallery`, `image`, `remove_image`, `components_present`
- `resources/js/Pages/Inventory/Products.jsx:537` — `file`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/inventory/products'` | `inventory.products` | `search` | `Inventory/Products.jsx:97` |
| `router.post` | POST | ``/inventory/products/${p.id}/toggle`` | `inventory.products.toggle` | `field` | `Inventory/Products.jsx:98` |
| `router.post` | POST | ``/inventory/products/${p.id}/adjust`` | `inventory.products.adjust` | `delta`, `reason` | `Inventory/Products.jsx:114` |
| `router.reload` | RELOAD | `{ preserveScroll: true }` | — | — | `Inventory/Products.jsx:256` |
| `router.get` | GET | `'/inventory/products'` | `inventory.products` | — | `Inventory/Products.jsx:284` |
| `router.get` | GET | `l.url` | — | — | `Inventory/Products.jsx:292` |
| `router.post` | POST | ``/inventory/products/${menu.p.id}/copy`` | `inventory.products.copy` | — | `Inventory/Products.jsx:332` |
| `router.delete` | DELETE | ``/inventory/products/${p.id}`` | `inventory.products.destroy` | `preserveScroll` | `Inventory/Products.jsx:334` |
| `router.patch` | PATCH | ``/inventory/variants/${v.id}`` | `inventory.variants.update` | `name`, `sku`, `price`, `cost`, `stock_delta`, `reason` | `Inventory/Products.jsx:359` |
| `router.delete` | DELETE | ``/inventory/variants/${v.id}`` | `inventory.variants.destroy` | `preserveScroll` | `Inventory/Products.jsx:375` |
| `router.post` | POST | ``/inventory/products/${p.id}/variants`` | `inventory.variants.store` | `name`, `price`, `stock_qty` | `Inventory/Products.jsx:416` |
| `router.delete` | DELETE | ``/inventory/categories/${c.id}`` | `inventory.categories.destroy` | `preserveScroll` | `Inventory/Products.jsx:435` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/Products.jsx:441` |
| `router.delete` | DELETE | ``/inventory/brands/${b.id}`` | `inventory.brands.destroy` | `preserveScroll` | `Inventory/Products.jsx:450` |
| `router.post` | POST | `'/inventory/brands'` | `inventory.brands.store` | `name` | `Inventory/Products.jsx:456` |
| `router.patch` | PATCH | ``/inventory/variants/${v.id}`` | `inventory.variants.update` | `name`, `sku`, `price`, `cost` | `Inventory/Products.jsx:471` |
| `router.post` | POST | ``/inventory/products/${product.id}/adjust`` | `inventory.products.adjust` | `delta`, `reason`, `note` | `Inventory/Products.jsx:579` |
| `useForm.post` | POST | ``/inventory/products/${product.id}`` | `inventory.products.import` | — | `Inventory/Products.jsx:503` |
| `useForm.post` | POST | `'/inventory/products/import'` | `inventory.products.import` | — | `Inventory/Products.jsx:538` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |

### `Inventory/Warranty`

- File: `resources/js/Pages/Inventory/Warranty.jsx` · default export `Warranty`
- Rendered by: `InventoryOpsController@warranty` — `app/Http/Controllers/InventoryOpsController.php:453` · props expression: `[ 'claims' => $claims->through(fn ($c) => [ 'id' => $c->id, 'claim_no' => $c->claim_no, 'product_id' => $c->product_id, 'product_name' => $c->product_id ? Prod…`
- Page-local partials included in the call tables: `resources/js/Pages/Inventory/ProductFields.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/inventory/warranty` | `inventory.warranty` | ['auth', 'verified', 'totp'] | shop · inventory · view |

**Props**

- `claims` (server; JSX) — PHP: `$claims->through(fn ($c) => [ 'id' => $c->id, 'claim_no' => $c->claim_no, 'product_id' => $c->product_id, 'product_name' => $c->product_id ? Product::find($c->product_id)?->name : null, 'customer_name' => $c->customer_name, 'customer_phone…`

```
claims: Laravel paginator {current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}
  data[] row: {
    status: scalar (string/number/bool/null — see PHP expression)
  }
```
- `counts` (server; JSX) — PHP: `[ 'total' => WarrantyClaim::where('business_id', $biz)->count(), 'open' => WarrantyClaim::where('business_id', $biz)->whereNotIn('status', ['closed', 'rejected', 'cancelled'])->count(), 'overdue' => WarrantyClaim::where('business_id', $biz…`

```
counts: {
  total: number
  open: number
  overdue: number
  closed: number
}
```
- `products` (server; JSX) — PHP: `Product::where('business_id', $biz)->orderBy('name')->get(['id', 'name', 'sku'])`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
}
```
- `vocab` (server; JSX) — PHP: `$vocab`

```
vocab: array of {
  turnaround_days: scalar (string/number/bool/null — see PHP expression)
  types: array of scalar/object (row fields not read by name in JSX)
  resolutions: scalar (string/number/bool/null — see PHP expression)
  reject_reasons: scalar (string/number/bool/null — see PHP expression)
  cancel_reasons: scalar (string/number/bool/null — see PHP expression)
  default_period: scalar (string/number/bool/null — see PHP expression)
  default_type: scalar (string/number/bool/null — see PHP expression)
  terms: scalar (string/number/bool/null — see PHP expression)
}
```
- `filters` (server; JSX) — PHP: `$request->only(['search', 'status'])`

```
filters: {
  search: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/inventory/warranty'` | `inventory.warranty` | `search`, `status`, `...extra` | `Inventory/Warranty.jsx:23` |
| `router.get` | GET | `claims.prev_page_url` | — | — | `Inventory/Warranty.jsx:102` |
| `router.get` | GET | `claims.next_page_url` | — | — | `Inventory/Warranty.jsx:103` |
| `router.post` | POST | `'/inventory/warranty'` | `inventory.warranty.store` | `<form>` | `Inventory/Warranty.jsx:129` |
| `router.patch` | PATCH | ``/inventory/warranty/${claim.id}`` | `inventory.warranty.update` | `<form>` | `Inventory/Warranty.jsx:168` |
| `router.post` | POST | `'/inventory/warranty-settings'` | `inventory.warranty.settings` | `default_period`, `default_type`, `terms`, `types`, `resolutions`, `reject_reasons`, `cancel_reasons`, `turnaround_days` | `Inventory/Warranty.jsx:232` |
| `router.reload` | RELOAD | `{ only: ['vocab'], preserveScroll: true }` | — | — | `Inventory/Warranty.jsx:239` |
| `router.post` | POST | `'/inventory/categories'` | `inventory.categories.store` | `name` | `Inventory/ProductFields.jsx:65` |


## Marketing

### `Marketing/Automation`

- File: `resources/js/Pages/Marketing/Automation.jsx` · default export `Automation`
- Rendered by: `MarketingController@automation` — `app/Http/Controllers/MarketingController.php:61` · props expression: `[ 'flows' => $flows, 'templates' => $templates, 'strip' => [ 'sent' => $sentMonth->count(), 'cost' => round($sentMonth->sum('cost'), 2), 'orders' => $month->su…`
- Page-local partials included in the call tables: `resources/js/Pages/Marketing/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/marketing` | `marketing.automation` | ['auth', 'verified', 'totp'] | shop · marketing · view |

**Props**

- `flows` (server; JSX) — PHP: `$flows`

```
flows: array of {
  group: scalar (string/number/bool/null — see PHP expression)
}
```
- `templates` (server; JSX) — PHP: `$templates`

```
templates: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  key: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  body: scalar (string/number/bool/null — see PHP expression)
  standard: scalar (string/number/bool/null — see PHP expression)
}
```
- `strip` (server; JSX) — PHP: `[ 'sent' => $sentMonth->count(), 'cost' => round($sentMonth->sum('cost'), 2), 'orders' => $month->sum('orders'), 'sales' => round($month->sum('sales'), 2), ]`

```
strip: {
  sent: number
  cost: number
  orders: array of scalar/object (row fields not read by name in JSX)
  sales: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/marketing/flows/${flow.key}`` | `marketing.flows.save` | `enabled`, `timing` | `Marketing/Automation.jsx:29` |
| `router.patch` | PATCH | ``/marketing/templates/${editing.id}`` | `marketing.templates.update` | `name`, `body` | `Marketing/Automation.jsx:81` |
| `router.post` | POST | `'/marketing/templates'` | `marketing.templates.store` | `name`, `body` | `Marketing/Automation.jsx:82` |
| `router.delete` | DELETE | ``/marketing/templates/${tpl.id}`` | `marketing.templates.delete` | `preserveScroll` | `Marketing/Automation.jsx:84` |

### `Marketing/Growth`

- File: `resources/js/Pages/Marketing/Growth.jsx` · default export `Growth`
- Rendered by: `GrowthController@index` — `app/Http/Controllers/GrowthController.php:58` · props expression: `[ 'summary' => $this->insights->summary($biz, $period), 'tasks' => $this->insights->tasksFor($biz, $this->canSeeRevenue($request)), 'can_revenue' => $this->can…`
- Page-local partials included in the call tables: `resources/js/Pages/Marketing/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/marketing/growth` | `marketing.growth` | ['auth', 'verified', 'totp'] | shop · marketing · view |

**Props**

- `summary` (server; JSX) — PHP: `$this->insights->summary($biz, $period)`

```
summary: {
  period: scalar (string/number/bool/null — see PHP expression)
  reached: {
    *: scalar (string/number/bool/null — see PHP expression)
  }
  stuck: array of scalar/object (row fields not read by name in JSX)
  ordered: scalar (string/number/bool/null — see PHP expression)
  estimated: scalar (string/number/bool/null — see PHP expression)
  data_check: scalar (string/number/bool/null — see PHP expression)
  wrote: scalar (string/number/bool/null — see PHP expression)
  prev: {
    wrote: scalar (string/number/bool/null — see PHP expression)
    ordered: scalar (string/number/bool/null — see PHP expression)
    conversion_pct: scalar (string/number/bool/null — see PHP expression)
  }
  conversion_pct: scalar (string/number/bool/null — see PHP expression)
  low_data: scalar (string/number/bool/null — see PHP expression)
  step_pct: {
    *: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `tasks` (server; JSX) — PHP: `$this->insights->tasksFor($biz, $this->canSeeRevenue($request))`

```
tasks: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  count: number
  est_value: bool
  status: scalar (string/number/bool/null — see PHP expression)
  priority: number
}
```
- `can_revenue` (server; JSX) — PHP: `$this->canSeeRevenue($request)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/marketing/growth'` | `marketing.growth` | `period` | `Marketing/Growth.jsx:54` |
| `fetch` | GET | `path` | — | — | `Marketing/Growth.jsx:36` |

### `Marketing/Report`

- File: `resources/js/Pages/Marketing/Report.jsx` · default export `Report`
- Rendered by: `MarketingController@report` — `app/Http/Controllers/MarketingController.php:272` · props expression: `[ 'rows' => $rows, 'totals' => [ 'sent' => collect($rows)->sum('sent'), 'orders' => collect($rows)->sum('orders'), 'sales' => round(collect($rows)->sum('sales'…`
- Page-local partials included in the call tables: `resources/js/Pages/Marketing/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/marketing/report` | `marketing.report` | ['auth', 'verified', 'totp'] | shop · marketing · view |

**Props**

- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  type: scalar (string/number/bool/null — see PHP expression)
  key: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  sent: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  sales: scalar (string/number/bool/null — see PHP expression)
  sms_cost: scalar (string/number/bool/null — see PHP expression)
  profit: scalar (string/number/bool/null — see PHP expression)
}
```
- `totals` (server; JSX) — PHP: `[ 'sent' => collect($rows)->sum('sent'), 'orders' => collect($rows)->sum('orders'), 'sales' => round(collect($rows)->sum('sales'), 2), 'sms_cost' => round(collect($rows)->sum('sms_cost'), 2), 'profit' => round(collect($rows)->sum('profit')…`

```
totals: {
  sent: array of scalar/object (row fields not read by name in JSX)
  orders: array of scalar/object (row fields not read by name in JSX)
  sales: number
  sms_cost: number
  profit: number
}
```
- `window_days` (server; JSX) — PHP: `$this->attr->windowDays($biz)`
- `preset` (server; JSX) — PHP: `$preset`
- `from` (server; JSX) — PHP: `$fromDate`
- `to` (server; JSX) — PHP: `$toDate`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/marketing/report'` | `marketing.report` | — | `Marketing/Report.jsx:13` |
| `router.post` | POST | `'/marketing/report/window'` | `marketing.report.window` | `days` | `Marketing/Report.jsx:14` |

### `Marketing/Sms`

- File: `resources/js/Pages/Marketing/Sms.jsx` · default export `Sms`
- Rendered by: `MarketingController@sms` — `app/Http/Controllers/MarketingController.php:169` · props expression: `[ 'balance' => $this->sms->balance($biz), 'rate' => $this->sms->rate($biz), 'success_rate' => $attempts > 0 ? (int) round($sentOk / $attempts * 100) : null, 'a…`
- Page-local partials included in the call tables: `resources/js/Pages/Marketing/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/marketing/sms` | `marketing.sms` | ['auth', 'verified', 'totp'] | shop · marketing · view |

**Props**

- `balance` (server; JSX) — PHP: `$this->sms->balance($biz)`
- `rate` (server; JSX) — PHP: `$this->sms->rate($biz)`
- `success_rate` (server; JSX) — PHP: `$attempts > 0 ? (int) round($sentOk / $attempts * 100) : null`
- `audiences` (server; JSX) — PHP: `$audiences`

```
audiences: array of {
  key: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  count: scalar (string/number/bool/null — see PHP expression)
  sendable: scalar (string/number/bool/null — see PHP expression)
}
```
- `dnd_count` (server; JSX) — PHP: `$this->sms->doNotSendCount($biz)`
- `templates` (server; JSX) — PHP: `$templates`

```
templates: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  body: scalar (string/number/bool/null — see PHP expression)
}
```
- `campaigns` (server; JSX) — PHP: `$campaignRows`

```
campaigns: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  date: scalar (string/number/bool/null — see PHP expression)
  recipients: scalar (string/number/bool/null — see PHP expression)
  audience_label: scalar (string/number/bool/null — see PHP expression)
  total_cost: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  sales: scalar (string/number/bool/null — see PHP expression)
  profit: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/marketing/sms/send'` | `marketing.sms.send` | `audience_key`, `message`, `coupon` | `Marketing/Sms.jsx:46` |


## Messages

### `Messages/AiActivity`

- File: `resources/js/Pages/Messages/AiActivity.jsx` · default export `AiActivity`
- Rendered by: `MessagesController@activity` — `app/Http/Controllers/MessagesController.php:414` · props expression: `[ 'metrics' => $metrics, 'stats' => [ 'ai_replies_today' => ChatMessage::where('business_id', $biz)->where('sender', 'ai')->whereDate('created_at', today())->c…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/messages/activity` | `messages.activity` | ['auth', 'verified', 'totp'] | shop · messages · view |

**Props**

- `metrics` (server; JSX) — PHP: `$metrics`

```
metrics: {
  auto_sent: number
  drafts: number
  flagged: number
  handed: number
  auto_rate: number
  talker_share: number
  avg_latency_s: number
}
```
- `stats` (server; JSX) — PHP: `[ 'ai_replies_today' => ChatMessage::where('business_id', $biz)->where('sender', 'ai')->whereDate('created_at', today())->count() + \App\Models\CommentReply::where('business_id', $biz)->where('sender', 'ai')->whereDate('created_at', today(…`

```
stats: {
  ai_replies_today: number
  sent_by_ai: number
  drafts_waiting: number
  handed: number
}
```
- `draftQueue` (server; JSX) — PHP: `array_merge($drafts, $commentDrafts)`

```
draftQueue: array of {
  kind: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  customer: scalar (string/number/bool/null — see PHP expression)
  channel: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  customer_text: scalar (string/number/bool/null — see PHP expression)
  summary_kind: scalar (string/number/bool/null — see PHP expression)
  body: scalar (string/number/bool/null — see PHP expression)
  rule: scalar (string/number/bool/null — see PHP expression)
  conversation_id: scalar (string/number/bool/null — see PHP expression)
}
```
- `handed` (server; JSX) — PHP: `$handed`

```
handed: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  customer: scalar (string/number/bool/null — see PHP expression)
  channel: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
  last: scalar (string/number/bool/null — see PHP expression)
}
```
- `ruleStats` (server; JSX) — PHP: `\App\Models\AiRule::where('business_id', $biz)->get()->map(function ($r) use ($biz) { $acts = AiActivity::where('business_id', $biz)->where('ai_rule_id', $r->id)->whereDate('created_at', today()); return ['name' => $r->name, 'count' => $ac…`

```
ruleStats: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  count: number
  last: bool
}
```
- `feed` (server; JSX) — PHP: `AiActivity::where('business_id', $biz)->latest('id')->limit(30)->get() ->map(fn ($a) => ['action' => $a->action, 'detail' => $a->detail, 'when' => $a->created_at?->diffForHumans(null, true)])->all()`

```
feed: array of {
  action: scalar (string/number/bool/null — see PHP expression)
  detail: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/messages/drafts/${d.id}/approve`` | `messages.drafts.approve` | — | `Messages/AiActivity.jsx:57` |
| `router.post` | POST | ``/messages/comment-replies/${d.id}/approve`` | `messages.commentReplies.approve` | — | `Messages/AiActivity.jsx:61` |

### `Messages/Comments`

- File: `resources/js/Pages/Messages/Comments.jsx` · default export `Comments`
- Rendered by: `CommentsController@index` — `app/Http/Controllers/CommentsController.php:32` · props expression: `[ 'shop_name' => app(\App\Services\SettingsService::class)->shopName($biz), 'comments' => $comments->map(fn ($c) => [ 'id' => $c->id, 'channel' => $c->channel,…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/messages/comments` | `messages.comments` | ['auth', 'verified', 'totp'] | shop · messages · view |

**Props**

- `shop_name` (server; JSX) — PHP: `app(\App\Services\SettingsService::class)->shopName($biz)`
- `comments` (server; JSX) — PHP: `$comments->map(fn ($c) => [ 'id' => $c->id, 'channel' => $c->channel, 'post_label' => $c->post_label, 'author_name' => $c->author_name, 'body' => $c->body, 'status' => $c->status, 'liked' => (bool) $c->liked, 'hidden_by_ai' => (bool) $c->h…`

```
comments: array of {
  channel: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  post_label: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `counts` (server; JSX) — PHP: `[ 'today' => $comments->filter(fn ($c) => $c->created_at && $c->created_at->between($todayFrom, $todayTo))->count(), 'awaiting' => $comments->where('status', 'awaiting')->count(), 'ai_handled' => $comments->filter(fn ($c) => $c->replies->w…`

```
counts: {
  today: number
  awaiting: number
  ai_handled: number
}
```
- `posts` (server; JSX) — PHP: `$comments->pluck('post_label')->unique()->values()->all()`

```
posts: array of scalar/object (row fields not read by name in JSX)
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `url` | — | `<data>` | `Messages/Comments.jsx:31` |
| `router.delete` | DELETE | ``/messages/comments/${c.id}`` | `messages.comments.destroy` | `preserveScroll` | `Messages/Comments.jsx:73` |
| `router.post` | POST | ``/messages/comment-replies/${reply.id}/approve`` | `messages.commentReplies.approve` | `<editing ? { body } : {}>` | `Messages/Comments.jsx:104` |
| `router.post` | POST | ``/messages/comment-replies/${reply.id}/reject`` | `messages.commentReplies.reject` | — | `Messages/Comments.jsx:106` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/ai-draft`` | `messages.comments.aiDraft` | — | `Messages/Comments.jsx:65` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/private-reply`` | `messages.comments.private` | — | `Messages/Comments.jsx:70` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/like`` | `messages.comments.like` | — | `Messages/Comments.jsx:71` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/hide`` | `messages.comments.hide` | — | `Messages/Comments.jsx:72` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/done`` | `messages.comments.done` | — | `Messages/Comments.jsx:74` |
| `useForm.post` | POST | ``/messages/comments/${c.id}/reply`` | `messages.comments.reply` | — | `Messages/Comments.jsx:80` |

### `Messages/Inbox`

- File: `resources/js/Pages/Messages/Inbox.jsx` · default export `Inbox`
- Rendered by: `MessagesController@inbox` — `app/Http/Controllers/MessagesController.php:204` · props expression: `[ 'conversations' => $list, // The 100-conversation cap is visible too (Hunt Y2-13): // the report count is global, the list is not. 'listTruncated' => $report…`
- Shared props read directly in this file: `auth`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/messages/inbox` | `messages.inbox` | ['auth', 'verified', 'totp'] | shop · messages · view |

**Props**

- `conversations` (server; JSX) — PHP: `$list`

```
conversations: array of {
  channel: scalar (string/number/bool/null — see PHP expression)
  customer_name: string
  phone: scalar (string/number/bool/null — see PHP expression)
  snippet: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  time: scalar (string/number/bool/null — see PHP expression)
  has_draft: scalar (string/number/bool/null — see PHP expression)
  ai_replied: scalar (string/number/bool/null — see PHP expression)
  needs_human: scalar (string/number/bool/null — see PHP expression)
  unread: scalar (string/number/bool/null — see PHP expression)
}
```
- `listTruncated` (server; JSX) — PHP: `$report['conversations'] > count($list)`
- `selected` (server; JSX) — PHP: `$selected`

```
selected: {
  channel: scalar (string/number/bool/null — see PHP expression)
  customer_name: string
  customer_phone: scalar (string/number/bool/null — see PHP expression)
  customer_address: scalar (string/number/bool/null — see PHP expression)
  product: {
    id: scalar (string/number/bool/null — see PHP expression)
  }
  id: scalar (string/number/bool/null — see PHP expression)
  window_open: scalar (string/number/bool/null — see PHP expression)
  ai_paused: scalar (string/number/bool/null — see PHP expression)
  thread_truncated: scalar (string/number/bool/null — see PHP expression)
  messages: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    direction: scalar (string/number/bool/null — see PHP expression)
    attachment_type: scalar (string/number/bool/null — see PHP expression)
    attachment_path: scalar (string/number/bool/null — see PHP expression)
    body: scalar (string/number/bool/null — see PHP expression)
    transcript: scalar (string/number/bool/null — see PHP expression)
    send_status: scalar (string/number/bool/null — see PHP expression)
    sender: scalar (string/number/bool/null — see PHP expression)
    rule: scalar (string/number/bool/null — see PHP expression)
  }
  drafts: scalar (string/number/bool/null — see PHP expression)
  stats: {
    orders: scalar (string/number/bool/null — see PHP expression)
    success: scalar (string/number/bool/null — see PHP expression)
    ltv: scalar (string/number/bool/null — see PHP expression)
  }
  ladder: array of scalar/object (row fields not read by name in JSX)
  neg_offer: scalar (string/number/bool/null — see PHP expression)
  orders: array of {
    invoice: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
    total: scalar (string/number/bool/null — see PHP expression)
  }
  bg: scalar (string/number/bool/null — see PHP expression)
  tx: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  avatar: scalar (string/number/bool/null — see PHP expression)
}
```
- `report` (server; JSX) — PHP: `$report`

```
report: {
  conversations: number
  ai_replies: number
  ai_approved: number
  drafts_waiting: number
  orders_from_chat: number
  orders_revenue: number
  rule_stats: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    count: number
    last: string
  }
}
```
- `aiMode` (server; JSX) — PHP: `$modeLabel`
- `aiPanic` (server; JSX) — PHP: `(bool) $auto['panic']`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Messages/Inbox.jsx:80` — `body`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.reload` | RELOAD | `{ only: ['conversations', 'selected', 'report'], preserveState: true, preserveScroll: true }` | — | — | `Messages/Inbox.jsx:36` |
| `router.post` | POST | ``/messages/drafts/${draft.id}/approve`` | `messages.drafts.approve` | `<editing ? { body } : {}>` | `Messages/Inbox.jsx:38` |
| `router.post` | POST | ``/messages/drafts/${draft.id}/reject`` | `messages.drafts.reject` | — | `Messages/Inbox.jsx:39` |
| `reply.post` | POST | ``/messages/conversations/${selected.id}/reply`` | `messages.reply` | `preserveScroll`, `onSuccess` | `Messages/Inbox.jsx:97` |
| `router.reload` | RELOAD | `{ only: ['conversations', 'selected', 'report'], preserveState: true, preserveScroll: true, onFinish: () => { pollingRef.current = false; }, }` | — | — | `Messages/Inbox.jsx:116` |
| `router.post` | POST | `'/messages/panic'` | `messages.panic` | — | `Messages/Inbox.jsx:181` |
| `router.post` | POST | ``/messages/conversations/${selected.id}/toggle-ai`` | `messages.toggleAi` | — | `Messages/Inbox.jsx:306` |


## Module

### `Module/Placeholder`

- File: `resources/js/Pages/Module/Placeholder.jsx` · default export `ModulePlaceholder`
- Rendered by: `route closure` — `routes/web.php:633` · props expression: `[ 'title' => ucwords(str_replace('-', ' ', $slug)), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/module/{slug}` | `module` | ['auth', 'verified', 'totp'] | account · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless(in_array($slug, ['task', 'call-center', 'ads', 'support'], true), 404);`

**Props**

- `title` (server; JSX) — PHP: `ucwords(str_replace('-', ' ', $slug))`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).


## Orders

### `Orders/AutoCall`

- File: `resources/js/Pages/Orders/AutoCall.jsx` · default export `AutoCall`
- Rendered by: `OrderToolsController@autocall` — `app/Http/Controllers/OrderToolsController.php:88` · props expression: `[ 'stats' => [ 'calls_today' => (clone $today)->count(), 'verified' => (clone $today)->where('outcome', 'verified')->count(), 'failed' => (clone $today)->where…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/autocall` | `orders.autocall` | ['auth', 'verified', 'totp'] | shop · callcenter · view |

**Props**

- `stats` (server; JSX) — PHP: `[ 'calls_today' => (clone $today)->count(), 'verified' => (clone $today)->where('outcome', 'verified')->count(), 'failed' => (clone $today)->whereIn('outcome', ['failed', 'no_answer', 'phone_off', 'wrong_number'])->count(), 'minutes' => (i…`

```
stats: {
  calls_today: number
  verified: number
  failed: number
  minutes: number
  waiting: number
  balance: number
}
```
- `waitingOrders` (server; JSX) — PHP: `Order::where('business_id', $biz)->where('status', 'Pending')->oldest() ->get()->map(fn ($o) => ['id' => $o->id, 'invoice' => $o->invoice_no, 'name' => $o->customer_name, 'phone' => $o->customer_phone, 'total' => (float) $o->grand_total])`

```
waitingOrders: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  total: number
}
```
- `logs` (server; JSX) — PHP: `CallLog::where('business_id', $biz)->latest('created_at')->limit(20)->get() ->map(fn ($l) => ['phone' => $l->phone, 'staff' => $l->staff_name, 'outcome' => $l->outcome, 'minutes' => $l->minutes, 'time' => DhakaTime::fmt($l->created_at, 'h:…`

```
logs: array of {
  phone: scalar (string/number/bool/null — see PHP expression)
  staff: scalar (string/number/bool/null — see PHP expression)
  outcome: scalar (string/number/bool/null — see PHP expression)
  minutes: scalar (string/number/bool/null — see PHP expression)
  time: string
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Orders/AutoCall.jsx:9` — `order_id`, `phone`, `outcome`, `minutes`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/orders/autocall/log'` | `orders.autocall.log` | `preserveScroll`, `onSuccess` | `Orders/AutoCall.jsx:10` |

### `Orders/AutoPick`

- File: `resources/js/Pages/Orders/AutoPick.jsx` · default export `AutoPick`
- Rendered by: `OrderToolsController@autopick` — `app/Http/Controllers/OrderToolsController.php:50` · props expression: `[ 'queues' => $queues, 'autoOpen' => (bool) $this->settings->bizGet($biz, "orders.{$biz}.autopick_auto_open", 'orders.autopick_auto_open', true), 'myToday' => …`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/autopick` | `orders.autopick` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `queues` (server; JSX) — PHP: `$queues`

```
queues: array of {
  status: scalar (string/number/bool/null — see PHP expression)
  count: scalar (string/number/bool/null — see PHP expression)
}
```
- `autoOpen` (server; JSX) — PHP: `(bool) $this->settings->bizGet($biz, "orders.{$biz}.autopick_auto_open", 'orders.autopick_auto_open', true)`
- `myToday` (server; JSX) — PHP: `$today`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/orders/autopick/toggle'` | `orders.autopick.toggle` | `enabled` | `Orders/AutoPick.jsx:20` |
| `router.get` | GET | ``/orders/autopick/${encodeURIComponent(q.status)}/next`` | `orders.autopick.next` | — | `Orders/AutoPick.jsx:31` |

### `Orders/BlockList`

- File: `resources/js/Pages/Orders/BlockList.jsx` · default export `BlockList`
- Rendered by: `OrderToolsController@blocklist` — `app/Http/Controllers/OrderToolsController.php:144` · props expression: `['blocks' => $blocks]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/block-list` | `orders.blocklist` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `blocks` (server; JSX) — PHP: `$blocks`

```
blocks: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  value: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
  added_by: scalar (string/number/bool/null — see PHP expression)
  blocked_at: string
  expires: string
  expired: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Orders/BlockList.jsx:11` — `type`, `value`, `reason`, `expires_days`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/orders/block-list'` | `orders.blocklist.store` | `preserveScroll`, `onSuccess` | `Orders/BlockList.jsx:13` |
| `router.post` | POST | `'/orders/block-list/cleanup'` | `orders.blocklist.cleanup` | — | `Orders/BlockList.jsx:25` |
| `router.delete` | DELETE | ``/orders/block-list/${b.id}`` | `orders.blocklist.destroy` | `preserveScroll` | `Orders/BlockList.jsx:50` |

### `Orders/Create`

- File: `resources/js/Pages/Orders/Create.jsx` · default export `Create`
- Rendered by: `OrderController@create` — `app/Http/Controllers/OrderController.php:454` · props expression: `[ 'prefill' => $prefill, 'sources' => OrderSource::where('business_id', $biz)->where('is_visible', true)->orderBy('sort') ->get(['code', 'label']), 'products' …`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/create` | `orders.create` | ['auth', 'verified', 'totp'] | shop · orders · edit |

**Props**

- `prefill` (server; JSX, default `{}`) — PHP: `$prefill`

```
prefill: {
  customer_name: string
  customer_phone: string
  customer_address: string
  product_id: {
    id: scalar (string/number/bool/null — see PHP expression)
    name: string
    sku: string
    price: scalar (string/number/bool/null — see PHP expression)
    stock: scalar (string/number/bool/null — see PHP expression)
    variants: scalar (string/number/bool/null — see PHP expression)
    image: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `sources` (server; JSX) — PHP: `OrderSource::where('business_id', $biz)->where('is_visible', true)->orderBy('sort') ->get(['code', 'label'])`

```
sources: array of {
  code: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
}
```
- `products` (server; JSX) — PHP: `$this->catalogue($biz)`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: string
  price: number
  stock: scalar (string/number/bool/null — see PHP expression)
  sku: string
  variants: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
}
```
- `couriers` (server; JSX) — PHP: `app(\App\Services\DeliveryMethodList::class)->forBusiness($biz)`

```
couriers: array of scalar/object (row fields not read by name in JSX)
```
- `allTags` (server; JSX, default `[]`) — PHP: `Order::where('business_id', $biz)->pluck('tags')->filter() ->flatMap(fn ($t) => is_array($t) ? $t : [])->unique()->values()`

```
allTags: array of scalar/object (row fields not read by name in JSX)
```
- `paymentMethods` (server; JSX, default `[]`) — PHP: `['bKash', 'Nagad', 'Rocket', 'Bank', 'Cash on Delivery']`

```
paymentMethods: array of string
```
- `defaults` (server; JSX) — PHP: `[ 'source' => (string) $this->settings->bizGet($biz, "orders.{$biz}.default_source", 'orders.default_source', ''), 'delivery_charge' => (float) $this->settings->bizGet($biz, "business.{$biz}.default_delivery_cost", 'business.default_delive…`

```
defaults: {
  source: string
  delivery_charge: number
  invoice_slug: string
}
```
- `toggles` (server; JSX) — PHP: `[ 'show_email' => (bool) $this->settings->bizGet($biz, "orders.{$biz}.show_email", 'orders.show_email', true), 'show_alt_number' => (bool) $this->settings->bizGet($biz, "orders.{$biz}.show_alt_number", 'orders.show_alt_number', false), 'ma…`

```
toggles: {
  show_email: bool
  show_alt_number: bool
  mandatory_source: bool
  mandatory_shipping_note: bool
  mandatory_advance_txn: bool
  cross_sale: bool
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Orders/Create.jsx:62` — `customer_name`, `customer_phone`, `customer_email`, `customer_address`, `district`, `area`, `source`, `delivery_method`, `shipping_note`, `delivery_note`, `preorder_reason`, `notify_date`, `discount`, `delivery_charge`, `advance`, `txn_id`, `tags`, `payment_method`, `reference_link`, `invoice_prefix`, `items`, `attachment`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `s.delete` | DELETE | `id` | — | — | `Orders/Create.jsx:139` |
| `form.post` | POST | `'/orders'` | `orders.store` | `forceFormData` | `Orders/Create.jsx:162` |

### `Orders/Dashboard`

- File: `resources/js/Pages/Orders/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `OrderToolsController@dashboard` — `app/Http/Controllers/OrderToolsController.php:289` · props expression: `[ 'filters' => $f, 'hasFilter' => $hasFilter, 'result' => $result, 'sources' => \App\Models\OrderSource::where('business_id', $biz)->orderBy('sort')->get(['cod…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/dashboard` | `orders.dashboard` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `filters` (server; JSX) — PHP: `$f`
- `hasFilter` (server; JSX) — PHP: `$hasFilter`
- `result` (server; JSX) — PHP: `$result`

```
result: {
  total: scalar (string/number/bool/null — see PHP expression)
  revenue: scalar (string/number/bool/null — see PHP expression)
  breakdown: scalar (string/number/bool/null — see PHP expression)
}
```
- `sources` (server; JSX) — PHP: `\App\Models\OrderSource::where('business_id', $biz)->orderBy('sort')->get(['code', 'label'])`

```
sources: array of {
  code: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
}
```
- `statuses` (server; JSX) — PHP: `array_merge(Order::STATUSES, Order::EXTRA_STATUSES)`

```
statuses: array of scalar/object (row fields not read by name in JSX)
```
- `couriers` (server; JSX) — PHP: `app(\App\Services\DeliveryMethodList::class)->forBusiness($biz)`

```
couriers: array of scalar/object (row fields not read by name in JSX)
```
- `processingStatuses` (server; JSX) — PHP: `Order::PROCESSING_STATUSES`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/orders/dashboard'` | `orders.dashboard` | — | `Orders/Dashboard.jsx:10` |
| `router.get` | GET | `'/orders/dashboard'` | `orders.dashboard` | — | `Orders/Dashboard.jsx:36` |

### `Orders/Index`

- File: `resources/js/Pages/Orders/Index.jsx` · default export `Index`
- Rendered by: `OrderController@index` — `app/Http/Controllers/OrderController.php:251` · props expression: `[ 'orders' => $page->items(), 'rows' => $rows, 'courierMethods' => \App\Models\CourierMethod::optionsFor($biz), 'unconnectedCouriers' => \App\Models\CourierMet…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`
- Shared props read directly in this file: `auth`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders` | `orders.index` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `orders` (server) — PHP: `$page->items()`

```
orders: array of scalar/object (row fields not read by name in JSX)
```
- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  created: string
  created_time: string
  name: scalar (string/number/bool/null — see PHP expression)
  phone: string
  address: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: string
    variant_name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
    price: number
    image: scalar (string/number/bool/null — see PHP expression)
    stock: bool
  }
  items_text: string
  total: number
  fraud: {
    rate: number
    verdict: string
    note: scalar (string/number/bool/null — see PHP expression)
    orders: scalar (string/number/bool/null — see PHP expression)
    delivered: scalar (string/number/bool/null — see PHP expression)
  }
  tags: scalar (string/number/bool/null — see PHP expression)
  site: scalar (string/number/bool/null — see PHP expression)
  site_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  woo_status: scalar (string/number/bool/null — see PHP expression)
  woo_status_label: scalar (string/number/bool/null — see PHP expression)
  processing_status: scalar (string/number/bool/null — see PHP expression)
  booking_status: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  courier_name: string
  advance: number
  cod: scalar (string/number/bool/null — see PHP expression)
  delivery_method: scalar (string/number/bool/null — see PHP expression)
  zone: scalar (string/number/bool/null — see PHP expression)
  auto_call: scalar (string/number/bool/null — see PHP expression)
  pbx_calls: number
  call_state: {
    calls: number
    missed: number
    last_outcome: scalar (string/number/bool/null — see PHP expression)
    pending_callback: bool
  }
  note: scalar (string/number/bool/null — see PHP expression)
  updated_ago: string
  processed_by: scalar (string/number/bool/null — see PHP expression)
  is_preorder: bool
  cross_sale: bool
  archived: bool
  suggested_method_id: scalar (string/number/bool/null — see PHP expression)
  suggested_reason: scalar (string/number/bool/null — see PHP expression)
}
```
- `courierMethods` (server; JSX, default `[]`) — PHP: `\App\Models\CourierMethod::optionsFor($biz)`

```
courierMethods: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  class: scalar (string/number/bool/null — see PHP expression)
  booking_mode: scalar (string/number/bool/null — see PHP expression)
  charge: scalar (string/number/bool/null — see PHP expression)
  charge_inside: number
  charge_outside: number
  is_default: scalar (string/number/bool/null — see PHP expression)
  is_preferred: scalar (string/number/bool/null — see PHP expression)
  has_store_id: bool
  stores: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    store_id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    is_default: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `unconnectedCouriers` (server; JSX, default `[]`) — PHP: `\App\Models\CourierMethod::unconnectedImplemented($biz)`

```
unconnectedCouriers: array of scalar/object (row fields not read by name in JSX)
```
- `pbx` (server; JSX) — PHP: `['configured' => CallCenterController::pbxConfigured($this->settings, $biz)]`

```
pbx: {
  configured: bool
}
```
- `counts` (server; JSX) — PHP: `$counts`

```
counts: {
  All: number
  Archived: number
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `filters` (server; JSX) — PHP: `['status' => $status, 'search' => $search, 'per_page' => $perPage, 'call' => (string) $request->query('call', ''), 'from' => $request->query('from', ''), 'to' => $request->query('to', ''), 'source' => $request->query('source', ''), 'proces…`

```
filters: {
  status: scalar (string/number/bool/null — see PHP expression)
  search: string
  per_page: number
  call: string
  from: scalar (string/number/bool/null — see PHP expression)
  to: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  processed_by: scalar (string/number/bool/null — see PHP expression)
  product_code: scalar (string/number/bool/null — see PHP expression)
  tag: scalar (string/number/bool/null — see PHP expression)
}
```
- `filterOptions` (server; JSX) — PHP: `[ 'sources' => OrderSource::where('business_id', $biz)->where('is_visible', true)->where('code', '!=', 'POS')->orderBy('sort')->get(['code', 'label']), 'staff' => User::where('business_id', $biz)->orderBy('name')->get(['id', 'name']), ]`

```
filterOptions: {
  sources: array of {
    code: scalar (string/number/bool/null — see PHP expression)
    label: scalar (string/number/bool/null — see PHP expression)
  }
  staff: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `pagination` (server; JSX) — PHP: `['current' => $page->currentPage(), 'last' => $page->lastPage(), 'total' => $page->total()]`

```
pagination: {
  current: number
  last: number
  total: number
}
```
- `pendingCount` (server; JSX) — PHP: `$counts['Pending'] ?? 0`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/orders/bulk-status'` | `orders.bulkStatus` | `ids`, `status` | `Orders/Index.jsx:92` |
| `router.post` | POST | ``/delivery/${o.id}/retry`` | `delivery.retry` | — | `Orders/Index.jsx:117` |
| `router.post` | POST | `'/orders/bulk-status'` | `orders.bulkStatus` | `ids`, `status` | `Orders/Index.jsx:190` |
| `router.get` | GET | `'/orders'` | `orders.index` | `...base`, `...patch` | `Orders/Index.jsx:194` |
| `router.get` | GET | ``/orders/next?from=${filters.status}`` | `orders.next` | — | `Orders/Index.jsx:216` |
| `router.post` | POST | ``/orders/${o.id}/archive`` | `orders.superedit.save` | — | `Orders/Index.jsx:305` |
| `router.post` | POST | ``/orders/${o.id}/unarchive`` | `orders.superedit.save` | — | `Orders/Index.jsx:309` |
| `router.delete` | DELETE | ``/orders/${deleteTarget.id}`` | `orders.destroy` | `data`, `preserveScroll`, `onSuccess` | `Orders/Index.jsx:350` |

### `Orders/Invoice`

- File: `resources/js/Pages/Orders/Invoice.jsx` · default export `Invoice`
- Rendered by: `OrderController@invoice` — `app/Http/Controllers/OrderController.php:1305` · props expression: `[ 'order' => [...$this->row($order), 'subtotal' => (float) $order->subtotal, 'discount' => (float) $order->discount, 'delivery_charge' => (float) $order->deliv…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/{order}/invoice` | `orders.invoice` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `order` (server; JSX) — PHP: `[...$this->row($order), 'subtotal' => (float) $order->subtotal, 'discount' => (float) $order->discount, 'delivery_charge' => (float) $order->delivery_charge, 'advance' => (float) $order->advance, 'due' => $order->due, 'payment_method' => $…`

```
order: {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  created: string
  created_time: string
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: string
    variant_name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
    price: number
    image: scalar (string/number/bool/null — see PHP expression)
    stock: bool
  }
  items_text: string
  total: number
  fraud: {
    rate: number
    verdict: string
    note: scalar (string/number/bool/null — see PHP expression)
    orders: scalar (string/number/bool/null — see PHP expression)
    delivered: scalar (string/number/bool/null — see PHP expression)
  }
  tags: scalar (string/number/bool/null — see PHP expression)
  site: scalar (string/number/bool/null — see PHP expression)
  site_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  woo_status: scalar (string/number/bool/null — see PHP expression)
  woo_status_label: scalar (string/number/bool/null — see PHP expression)
  processing_status: scalar (string/number/bool/null — see PHP expression)
  booking_status: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  courier_name: string
  advance: number
  cod: scalar (string/number/bool/null — see PHP expression)
  delivery_method: scalar (string/number/bool/null — see PHP expression)
  zone: scalar (string/number/bool/null — see PHP expression)
  auto_call: scalar (string/number/bool/null — see PHP expression)
  pbx_calls: number
  call_state: {
    calls: number
    missed: number
    last_outcome: scalar (string/number/bool/null — see PHP expression)
    pending_callback: bool
  }
  note: scalar (string/number/bool/null — see PHP expression)
  updated_ago: string
  processed_by: scalar (string/number/bool/null — see PHP expression)
  is_preorder: bool
  cross_sale: bool
  archived: bool
  subtotal: number
  discount: number
  delivery_charge: number
  due: scalar (string/number/bool/null — see PHP expression)
  payment_method: scalar (string/number/bool/null — see PHP expression)
}
```
- `business` (server; JSX) — PHP: `[ 'name' => $this->settings->shopName($order->business_id), 'mobile' => $this->settings->shopContact($order->business_id, 'mobile'), 'address' => $this->settings->shopContact($order->business_id, 'address'), ]`

```
business: {
  name: string
  mobile: string
  address: string
}
```
- `template` (server; JSX) — PHP: `(string) $this->settings->bizGet($order->business_id, "invoice.{$order->business_id}.template", 'invoice.template', 'a4')`
- `showSku` (server; JSX, default `true`) — PHP: `(bool) $this->settings->bizGet($order->business_id, "invoice.{$order->business_id}.show_sku", 'invoice.show_sku', true)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Orders/PackingSlip`

- File: `resources/js/Pages/Orders/PackingSlip.jsx` · default export `PackingSlip`
- Rendered by: `DeliveryController@packingSlip` — `app/Http/Controllers/DeliveryController.php:461` · props expression: `[ 'order' => [ 'invoice' => $order->invoice, 'customer_name' => $order->customer_name, 'customer_phone' => $order->customer_phone, 'address' => $order->address…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/{order}/packing-slip` | `orders.packingSlip` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($order->business_id === $this->biz($request), 404);`

**Props**

- `order` (server; JSX) — PHP: `[ 'invoice' => $order->invoice, 'customer_name' => $order->customer_name, 'customer_phone' => $order->customer_phone, 'address' => $order->address, 'area' => $order->area, 'district' => $order->district, 'cod' => $order->codAmount(), 'cour…`

```
order: {
  invoice: scalar (string/number/bool/null — see PHP expression)
  customer_name: scalar (string/number/bool/null — see PHP expression)
  customer_phone: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  area: scalar (string/number/bool/null — see PHP expression)
  district: scalar (string/number/bool/null — see PHP expression)
  cod: scalar (string/number/bool/null — see PHP expression)
  courier: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  consignment_id: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    name: string
    qty: scalar (string/number/bool/null — see PHP expression)
  }
  delivery_note: scalar (string/number/bool/null — see PHP expression)
}
```
- `shop` (server; JSX) — PHP: `[ 'name' => $settings->shopName($order->business_id), 'mobile' => $settings->shopContact($order->business_id, 'mobile'), 'address' => $settings->shopContact($order->business_id, 'address'), ]`

```
shop: {
  name: scalar (string/number/bool/null — see PHP expression)
  mobile: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
}
```
- `template` (server; JSX) — PHP: `$request->query('doc') === 'shipping-label' ? (string) $settings->bizGet($order->business_id, "invoice.{$order->business_id}.shipping_label_template", 'invoice.shipping_label_template', 'label') : (string) $settings->bizGet($order->busines…`
- `doc` (server; JSX, default `'sticker'`) — PHP: `$request->query('doc') === 'shipping-label' ? 'shipping-label' : 'sticker'`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Orders/PosIndex`

- File: `resources/js/Pages/Orders/PosIndex.jsx` · default export `PosIndex`
- Rendered by: `OrderController@posOrders` — `app/Http/Controllers/OrderController.php:320` · props expression: `[ 'rows' => collect($page->items())->map(fn ($o) => [ 'id' => $o->id, 'invoice' => $o->invoice, 'when' => DhakaTime::fmt($o->created_at, 'd M Y, h:i A'), 'cust…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/pos` | `orders.pos` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `rows` (server; JSX) — PHP: `collect($page->items())->map(fn ($o) => [ 'id' => $o->id, 'invoice' => $o->invoice, 'when' => DhakaTime::fmt($o->created_at, 'd M Y, h:i A'), 'customer' => $o->customer_name, 'phone' => $o->customer_phone, 'items' => $o->items->map(fn ($i)…`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  when: string
  customer: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  items: string
  total: number
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `summary` (server; JSX) — PHP: `$summary`

```
summary: {
  today_sales: number
  today_orders: number
  month_sales: number
  month_orders: number
  range_sales: number
  range_orders: number
}
```
- `filters` (server; JSX) — PHP: `['search' => $search, 'from' => $from, 'to' => $to, 'per_page' => $perPage]`

```
filters: {
  search: string
  from: string
  to: string
  per_page: number
}
```
- `pagination` (server; JSX) — PHP: `['current' => $page->currentPage(), 'last' => $page->lastPage(), 'total' => $page->total()]`

```
pagination: {
  current: number
  last: number
  total: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/orders/pos'` | `orders.pos` | `search`, `from`, `to`, `per_page`, `...extra` | `Orders/PosIndex.jsx:16` |
| `router.get` | GET | `'/orders/pos'` | `orders.pos` | — | `Orders/PosIndex.jsx:62` |
| `router.visit` | GET(visit) | ``/orders/${r.id}`` | `orders.pos` | — | `Orders/PosIndex.jsx:80` |

### `Orders/Preorders`

- File: `resources/js/Pages/Orders/Preorders.jsx` · default export `Preorders`
- Rendered by: `OrderToolsController@preorders` — `app/Http/Controllers/OrderToolsController.php:210` · props expression: `[ 'orders' => $q->get()->map(fn ($o) => ['id' => $o->id, 'invoice' => $o->invoice_no, 'name' => $o->customer_name, 'phone' => $o->customer_phone, 'items_text' …`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/preorders` | `orders.preorders` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `orders` (server; JSX) — PHP: `$q->get()->map(fn ($o) => ['id' => $o->id, 'invoice' => $o->invoice_no, 'name' => $o->customer_name, 'phone' => $o->customer_phone, 'items_text' => $o->items->map(fn ($i) => $i->name)->implode(', '), 'reason' => $o->preorder_reason, 'notif…`

```
orders: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  items_text: string
  reason: scalar (string/number/bool/null — see PHP expression)
  notify_date: string
  notified: bool
  status: scalar (string/number/bool/null — see PHP expression)
  total: number
}
```
- `counts` (server; JSX) — PHP: `$counts`

```
counts: {
  all: number
  notified: number
  pending: number
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `tab` (server; JSX) — PHP: `$tab`
- `reasons` (server; JSX) — PHP: `Order::where('business_id', $biz)->where('is_preorder', true) ->whereNotNull('preorder_reason')->distinct()->pluck('preorder_reason')->filter()->values()`

```
reasons: array of scalar/object (row fields not read by name in JSX)
```
- `filters` (server; JSX) — PHP: `['reason' => $reason, 'code' => $code]`

```
filters: {
  reason: string
  code: string
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/orders/preorders'` | `orders.preorders` | `tab`, `reason`, `code` | `Orders/Preorders.jsx:12` |
| `router.get` | GET | `'/orders/preorders'` | `orders.preorders` | `tab`, `reason`, `code` | `Orders/Preorders.jsx:38` |
| `router.post` | POST | ``/orders/preorders/${o.id}/notify`` | `orders.preorders.notify` | — | `Orders/Preorders.jsx:55` |

### `Orders/Show`

- File: `resources/js/Pages/Orders/Show.jsx` · default export `Show`
- Rendered by: `OrderController@show` — `app/Http/Controllers/OrderController.php:718` · props expression: `[ 'order' => [ ...$this->row($order, $rate, OrderSource::where('business_id', $biz)->pluck('label', 'code')->all()), 'email' => $order->customer_email, 'distri…`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`
- Shared props read directly in this file: `auth`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/{order}` | `orders.show` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `order` (server; JSX) — PHP: `[ ...$this->row($order, $rate, OrderSource::where('business_id', $biz)->pluck('label', 'code')->all()), 'email' => $order->customer_email, 'district' => $order->district, 'area' => $order->area, 'subtotal' => (float) $order->subtotal, 'dis…`

```
order: {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  created: string
  created_time: string
  name: scalar (string/number/bool/null — see PHP expression)
  phone: string
  address: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: string
    variant_name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    qty: scalar (string/number/bool/null — see PHP expression)
    price: number
    image: scalar (string/number/bool/null — see PHP expression)
    stock: bool
  }
  items_text: string
  total: number
  fraud: {
    rate: number
    verdict: {
      Consider: scalar (string/number/bool/null — see PHP expression)
    }
    note: scalar (string/number/bool/null — see PHP expression)
    orders: scalar (string/number/bool/null — see PHP expression)
    delivered: scalar (string/number/bool/null — see PHP expression)
  }
  tags: scalar (string/number/bool/null — see PHP expression)
  site: scalar (string/number/bool/null — see PHP expression)
  site_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  woo_status: scalar (string/number/bool/null — see PHP expression)
  woo_status_label: scalar (string/number/bool/null — see PHP expression)
  processing_status: scalar (string/number/bool/null — see PHP expression)
  booking_status: scalar (string/number/bool/null — see PHP expression)
  tracking_id: scalar (string/number/bool/null — see PHP expression)
  courier_name: string
  advance: number
  cod: scalar (string/number/bool/null — see PHP expression)
  delivery_method: scalar (string/number/bool/null — see PHP expression)
  zone: scalar (string/number/bool/null — see PHP expression)
  auto_call: scalar (string/number/bool/null — see PHP expression)
  pbx_calls: number
  call_state: {
    calls: number
    missed: number
    last_outcome: scalar (string/number/bool/null — see PHP expression)
    pending_callback: bool
  }
  note: scalar (string/number/bool/null — see PHP expression)
  updated_ago: string
  processed_by: scalar (string/number/bool/null — see PHP expression)
  is_preorder: bool
  cross_sale: bool
  archived: bool
  email: scalar (string/number/bool/null — see PHP expression)
  district: scalar (string/number/bool/null — see PHP expression)
  area: scalar (string/number/bool/null — see PHP expression)
  subtotal: number
  discount: number
  delivery_charge: number
  advance_collected: bool
  advance_amount: number
  advance_method: scalar (string/number/bool/null — see PHP expression)
  advance_refunded: scalar (string/number/bool/null — see PHP expression)
  due: scalar (string/number/bool/null — see PHP expression)
  txn_id: scalar (string/number/bool/null — see PHP expression)
  alt_phone: scalar (string/number/bool/null — see PHP expression)
  delivery_method_select: scalar (string/number/bool/null — see PHP expression)
  booked_courier: scalar (string/number/bool/null — see PHP expression)
  delivery_note: scalar (string/number/bool/null — see PHP expression)
  shipping_note: scalar (string/number/bool/null — see PHP expression)
  cancellation_reason: scalar (string/number/bool/null — see PHP expression)
  payment_method: scalar (string/number/bool/null — see PHP expression)
  ip: scalar (string/number/bool/null — see PHP expression)
  device: scalar (string/number/bool/null — see PHP expression)
  created_ago: string
  attachments: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    url: scalar (string/number/bool/null — see PHP expression)
  }
  approved_at: string
  courier_method_id: scalar (string/number/bool/null — see PHP expression)
  courier_label: scalar (string/number/bool/null — see PHP expression)
  courier_status: scalar (string/number/bool/null — see PHP expression)
  consignment_id: scalar (string/number/bool/null — see PHP expression)
  pickup_store_name: scalar (string/number/bool/null — see PHP expression)
  shipped_at: string
  history: array of {
    text: bool
    time: string
    date: string
  }
  activities: array of {
    kind: scalar (string/number/bool/null — see PHP expression)
    text: scalar (string/number/bool/null — see PHP expression)
    time: string
    date: string
  }
  customer_name: scalar (string/number/bool/null — see PHP expression)
}
```
- `customer` (server; JSX) — PHP: `[ 'orders' => $rate['orders'], 'delivered' => $rate['delivered'], 'returned' => $rate['returned'], 'cancelled' => Order::where('business_id', $biz)->where('customer_phone', $order->customer_phone)->where('status', 'Cancelled')->count(), 'r…`

```
customer: {
  orders: scalar (string/number/bool/null — see PHP expression)
  delivered: scalar (string/number/bool/null — see PHP expression)
  returned: scalar (string/number/bool/null — see PHP expression)
  cancelled: number
  rate: scalar (string/number/bool/null — see PHP expression)
  verdict: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  per_courier: array of scalar/object (row fields not read by name in JSX)
  network: scalar (string/number/bool/null — see PHP expression)
  headline: string
  is_returning: scalar (string/number/bool/null — see PHP expression)
}
```
- `couriers` (server; JSX) — PHP: `app(\App\Services\DeliveryMethodList::class)->forBusiness($biz)`

```
couriers: array of scalar/object (row fields not read by name in JSX)
```
- `courierMethods` (server; JSX, default `[]`) — PHP: `\App\Models\CourierMethod::where('business_id', $biz)->where('is_active', true)->with('pickupStores')->orderBy('name')->get()->map(function ($m) use ($order, $suggestion) { return ['id' => $m->id, 'name' => $m->name, 'label' => $m->label()…`

```
courierMethods: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
  class: scalar (string/number/bool/null — see PHP expression)
  booking_mode: scalar (string/number/bool/null — see PHP expression)
  charge: scalar (string/number/bool/null — see PHP expression)
  is_default: scalar (string/number/bool/null — see PHP expression)
  is_preferred: scalar (string/number/bool/null — see PHP expression)
  suggested: bool
  has_store_id: bool
  suggested_reason: bool
  stores: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    store_id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    is_default: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `unconnectedCouriers` (server; JSX, default `[]`) — PHP: `\App\Models\CourierMethod::unconnectedImplemented($biz)`

```
unconnectedCouriers: array of scalar/object (row fields not read by name in JSX)
```
- `sources` (server; JSX) — PHP: `OrderSource::where('business_id', $biz)->where('is_visible', true)->orderBy('sort')->get(['code', 'label'])`

```
sources: array of {
  code: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
}
```
- `products` (server; JSX) — PHP: `$this->catalogue($biz)`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  stock: scalar (string/number/bool/null — see PHP expression)
}
```
- `processingStatuses` (server; JSX) — PHP: `Order::PROCESSING_STATUSES`

```
processingStatuses: array of scalar/object (row fields not read by name in JSX)
```
- `changeStatusOptions` (server; JSX, default `null`) — PHP: `$order->changeStatusOptions()`

```
changeStatusOptions: array of scalar/object (row fields not read by name in JSX)
```
- `deliverableByHand` (server; JSX, default `false`) — PHP: `$order->deliverableByHand()`
- `cancelReasons` (server; JSX) — PHP: `Order::CANCEL_REASONS`

```
cancelReasons: array of scalar/object (row fields not read by name in JSX)
```
- `pendingCount` (server; JSX) — PHP: `Order::where('business_id', $biz)->where('status', 'Pending')->count()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Orders/Show.jsx:172` — `source`, `processing_status`, `cancellation_reason`, `delivery_method`, `delivery_note`, `shipping_note`, `tags`, `note`, `advance_payment`, `discount`, `delivery_charge`, `cross_sale`, `is_preorder`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.patch` | PATCH | ``/orders/${orderId}/items/${item.id}`` | `orders.items.update` | `qty`, `price` | `Orders/Show.jsx:56` |
| `router.delete` | DELETE | ``/orders/${orderId}/items/${item.id}`` | `orders.items.destroy` | `preserveScroll` | `Orders/Show.jsx:72` |
| `router.post` | POST | ``/orders/${order.id}/items`` | `orders.superedit.save` | `product_id`, `qty` | `Orders/Show.jsx:139` |
| `router.post` | POST | `'/settings/courier-methods'` | `settings.courierMethods` | `name` | `Orders/Show.jsx:140` |
| `router.reload` | RELOAD | `{ preserveScroll: true }` | — | — | `Orders/Show.jsx:157` |
| `form.patch` | PATCH | ``/orders/${order.id}`` | `orders.update` | `preserveScroll`, `onSuccess` | `Orders/Show.jsx:201` |
| `router.post` | POST | ``/orders/${order.id}/approve`` | `orders.superedit.save` | `next` | `Orders/Show.jsx:202` |
| `router.post` | POST | ``/orders/${order.id}/sms`` | `orders.superedit.save` | `type` | `Orders/Show.jsx:203` |
| `router.post` | POST | ``/orders/${order.id}/block`` | `orders.superedit.save` | `type` | `Orders/Show.jsx:204` |
| `router.post` | POST | ``/orders/${order.id}/refund-advance`` | `orders.superedit.save` | — | `Orders/Show.jsx:390` |
| `router.post` | POST | ``/delivery/${order.id}/retry`` | `delivery.retry` | — | `Orders/Show.jsx:408` |
| `router.post` | POST | ``/delivery/${order.id}/change-courier`` | `delivery.changeCourier` | `method_id` | `Orders/Show.jsx:418` |
| `router.post` | POST | ``/delivery/${order.id}/force-check`` | `delivery.forceCheck` | — | `Orders/Show.jsx:434` |
| `router.post` | POST | ``/orders/${order.id}/archive`` | `orders.superedit.save` | — | `Orders/Show.jsx:548` |
| `router.post` | POST | ``/orders/${order.id}/unarchive`` | `orders.superedit.save` | — | `Orders/Show.jsx:551` |
| `router.delete` | DELETE | ``/orders/${order.id}`` | `orders.destroy` | `data` | `Orders/Show.jsx:613` |
| `fetch` | POST | `'/delivery/scan'` | `delivery.scan.apply` | `code`, `type` | `Orders/Show.jsx:150` |

### `Orders/SuperEdit`

- File: `resources/js/Pages/Orders/SuperEdit.jsx` · default export `SuperEdit`
- Rendered by: `OrderToolsController@superEdit` — `app/Http/Controllers/OrderToolsController.php:369` · props expression: `[ 'order' => $order, 'searched' => $request->query('invoice'), 'statuses' => array_merge(Order::STATUSES, Order::EXTRA_STATUSES), 'recent' => $recent, ]`
- Page-local partials included in the call tables: `resources/js/Pages/Orders/ui.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/orders/super-edit` | `orders.superedit` | ['auth', 'verified', 'totp'] | shop · orders · edit · ownerOnly |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `->when(! $user->isPlatformAdmin(), fn ($q) => $q->where('business_id', $biz))`
- `->when(! $user->isPlatformAdmin(), fn ($q) => $q->whereHas('order', fn ($o) => $o->where('business_id', $biz)))`

**Props**

- `order` (server; JSX) — PHP: `$order`

```
order: {
  status: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  items_text: scalar (string/number/bool/null — see PHP expression)
  total: scalar (string/number/bool/null — see PHP expression)
}
```
- `searched` (server; JSX) — PHP: `$request->query('invoice')`
- `statuses` (server; JSX) — PHP: `array_merge(Order::STATUSES, Order::EXTRA_STATUSES)`

```
statuses: array of scalar/object (row fields not read by name in JSX)
```
- `recent` (server; JSX) — PHP: `$recent`

```
recent: array of {
  text: scalar (string/number/bool/null — see PHP expression)
  time: string
  by: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Orders/SuperEdit.jsx:9` — `status`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | ``/orders/super-edit/${order.id}`` | `orders.superedit.save` | `preserveScroll` | `Orders/SuperEdit.jsx:10` |
| `router.get` | GET | `'/orders/super-edit'` | `orders.superedit` | `invoice` | `Orders/SuperEdit.jsx:21` |
| `router.get` | GET | `'/orders/super-edit'` | `orders.superedit` | `invoice` | `Orders/SuperEdit.jsx:22` |
| `router.get` | GET | `'/orders/super-edit'` | `orders.superedit` | — | `Orders/SuperEdit.jsx:42` |


## Platform

### `Platform/AuditLog`

- File: `resources/js/Pages/Platform/AuditLog.jsx` · default export `AuditLog`
- Rendered by: `PlatformController@auditLog` — `app/Http/Controllers/PlatformController.php:375` · props expression: `[ 'rows' => $rows, 'decisions' => $decisions, 'pagination' => [ 'page' => $page, 'last_page' => $lastPage, 'total' => $total, 'from' => $total === 0 ? 0 : ($pa…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/audit-log` | `platform.auditLog` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  admin_name: scalar (string/number/bool/null — see PHP expression)
  admin_email: scalar (string/number/bool/null — see PHP expression)
  shop: scalar (string/number/bool/null — see PHP expression)
  entered_at: scalar (string/number/bool/null — see PHP expression)
  exited_at: scalar (string/number/bool/null — see PHP expression)
  duration: scalar (string/number/bool/null — see PHP expression)
  state: scalar (string/number/bool/null — see PHP expression)
  blocked: scalar (string/number/bool/null — see PHP expression)
}
```
- `decisions` (server; JSX, default `[]`) — PHP: `$decisions`

```
decisions: array of {
  admin_name: string
  admin_email: scalar (string/number/bool/null — see PHP expression)
  shop: string
  action: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```
- `pagination` (server; JSX) — PHP: `[ 'page' => $page, 'last_page' => $lastPage, 'total' => $total, 'from' => $total === 0 ? 0 : ($page - 1) * $perPage + 1, 'to' => min($total, $page * $perPage), ]`

```
pagination: {
  page: scalar (string/number/bool/null — see PHP expression)
  last_page: scalar (string/number/bool/null — see PHP expression)
  total: number
  from: bool
  to: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Approvals`

- File: `resources/js/Pages/Platform/CallCenter/Approvals.jsx` · default export `Approvals`
- Rendered by: `CallCenterAdminController@approvals` — `app/Http/Controllers/CallCenterAdminController.php:43` · props expression: `$this->common() + [ 'payments' => $this->admin->payments(), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/approvals` | `platform.callCenter.approvals` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `payments` (server; JSX, default `[]`) — PHP: `$this->admin->payments()`

```
payments: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  businessId: number
  shop: string
  owner: string
  kind: scalar (string/number/bool/null — see PHP expression)
  title: string
  amount: number
  expected: number
  method: scalar (string/number/bool/null — see PHP expression)
  from: scalar (string/number/bool/null — see PHP expression)
  trx: scalar (string/number/bool/null — see PHP expression)
  agoMin: number
  status: scalar (string/number/bool/null — see PHP expression)
  rejectReason: scalar (string/number/bool/null — see PHP expression)
  duplicate: number
  meta: {
    packageName: scalar (string/number/bool/null — see PHP expression)
    staffLimit: scalar (string/number/bool/null — see PHP expression)
    number: scalar (string/number/bool/null — see PHP expression)
    ext: scalar (string/number/bool/null — see PHP expression)
    minutes: number
  }
  balanceMinutes: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Audit`

- File: `resources/js/Pages/Platform/CallCenter/Audit.jsx` · default export `Audit`
- Rendered by: `CallCenterAdminController@audit` — `app/Http/Controllers/CallCenterAdminController.php:325` · props expression: `$this->common() + [ 'entries' => $this->admin->audit(), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/activity-log` | `platform.callCenter.audit` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `entries` (server; JSX, default `[]`) — PHP: `$this->admin->audit()`

```
entries: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  text: scalar (string/number/bool/null — see PHP expression)
  who: string
  agoMin: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Leads`

- File: `resources/js/Pages/Platform/CallCenter/Leads.jsx` · default export `Leads`
- Rendered by: `CallCenterAdminController@leads` — `app/Http/Controllers/CallCenterAdminController.php:302` · props expression: `$this->common() + [ 'leads' => $this->admin->leads(), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/contact-leads` | `platform.callCenter.leads` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `leads` (server; JSX, default `[]`) — PHP: `$this->admin->leads()`

```
leads: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: string
  phone: scalar (string/number/bool/null — see PHP expression)
  agoMin: number
  status: scalar (string/number/bool/null — see PHP expression)
  note: string
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Numbers`

- File: `resources/js/Pages/Platform/CallCenter/Numbers.jsx` · default export `Numbers`
- Rendered by: `CallCenterAdminController@numbers` — `app/Http/Controllers/CallCenterAdminController.php:161` · props expression: `$this->common() + [ 'numbers' => $numbers, 'shared' => [ 'number' => $this->config->sharedNumber(), 'users' => \App\Models\CallAccount::where('number_mode', 's…`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/number-stock` | `platform.callCenter.numbers` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server; JSX, default `{}`) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `numbers` (server; JSX, default `[]`) — PHP: `$numbers`

```
numbers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  number: array of scalar/object (row fields not read by name in JSX)
  provider: string
  status: scalar (string/number/bool/null — see PHP expression)
  shop: string
  packageName: array of scalar/object (row fields not read by name in JSX)
  ext: scalar (string/number/bool/null — see PHP expression)
  sale: number
  cost: number
  host: string
  username: string
  hasPassword: bool
}
```
- `shared` (server; JSX, default `{}`) — PHP: `[ 'number' => $this->config->sharedNumber(), 'users' => \App\Models\CallAccount::where('number_mode', 'shared')->count(), ]`

```
shared: {
  number: string
  users: number
}
```
- `income` (server; JSX, default `{}`) — PHP: `[ 'sales' => (float) $assigned->sum('sale'), 'profit' => (float) $assigned->sum(fn ($n) => $n['sale'] - $n['cost']), 'unsold' => (float) $available->sum('sale'), ]`

```
income: {
  sales: number
  profit: number
  unsold: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Overview`

- File: `resources/js/Pages/Platform/CallCenter/Overview.jsx` · default export `Overview`
- Rendered by: `CallCenterAdminController@overview` — `app/Http/Controllers/CallCenterAdminController.php:38` · props expression: `$this->common() + $this->admin->overview()`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->admin->overview()` resolved from app/Services/CallCenter/CallAdminService.php::overview() return array
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center` | `platform.callCenter.overview` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `stats` (server; JSX, default `{}`) — PHP: `[ 'pending' => $pending->count(), 'active' => count(array_filter($sellers, fn ($s) => $s['state'] === 'active')), 'totalSellers' => count($sellers), 'revenue7' => array_sum(array_column($chart, 'amount')), 'minutesHeld' => array_sum(array_…`

```
stats: {
  pending: number
  active: number
  totalSellers: number
  revenue7: scalar (string/number/bool/null — see PHP expression)
  minutesHeld: scalar (string/number/bool/null — see PHP expression)
}
```
- `attention` (server; JSX, default `{}`) — PHP: `[ 'pending' => $pending->count(), 'oldestAgoMin' => $pending->first() ? (int) $pending->first()->created_at->diffInMinutes(now()) : 0, 'dueNames' => array_column($due, 'shop'), 'low' => array_map(fn ($s) => ['name' => $s['shop'], 'minutes'…`

```
attention: {
  pending: number
  oldestAgoMin: array of scalar/object (row fields not read by name in JSX)
  dueNames: array of scalar/object (row fields not read by name in JSX)
  low: array of {
    name: scalar (string/number/bool/null — see PHP expression)
    minutes: scalar (string/number/bool/null — see PHP expression)
  }
  newLeads: number
  availableNumbers: number
}
```
- `chart` (server; JSX, default `[]`) — PHP: `$chart`

```
chart: array of {
  amount: scalar (string/number/bool/null — see PHP expression)
  daysAgo: scalar (string/number/bool/null — see PHP expression)
}
```
- `stock` (server; JSX, default `{}`) — PHP: `[ 'available' => $numbers->where('status', CallNumber::AVAILABLE)->count(), 'requested' => $numbers->where('status', CallNumber::REQUESTED)->count(), 'assigned' => $numbers->where('status', CallNumber::ASSIGNED)->count(), 'profit' => (floa…`

```
stock: {
  available: number
  requested: number
  assigned: number
  profit: number
}
```
- `revenueByKind` (server; JSX, default `{}`) — PHP: `$byKind + ['total' => array_sum($byKind)]`

```
revenueByKind: {
  *: scalar (string/number/bool/null — see PHP expression)
  total: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Pricing`

- File: `resources/js/Pages/Platform/CallCenter/Pricing.jsx` · default export `Pricing`
- Rendered by: `CallCenterAdminController@pricing` — `app/Http/Controllers/CallCenterAdminController.php:228` · props expression: `$this->common() + [ 'packages' => CallPackage::where('is_contact_only', false)->orderBy('sort')->orderBy('id')->get() ->map(fn (CallPackage $p) => [ 'id' => $p…`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/packages-pricing` | `platform.callCenter.pricing` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server; JSX, default `{}`) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `packages` (server; JSX, default `[]`) — PHP: `CallPackage::where('is_contact_only', false)->orderBy('sort')->orderBy('id')->get() ->map(fn (CallPackage $p) => [ 'id' => $p->id, 'name' => $p->name, 'price' => $p->price_monthly !== null ? (float) $p->price_monthly : null, 'staffLimit' =…`

```
packages: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  staffLimit: scalar (string/number/bool/null — see PHP expression)
  isActive: bool
  isContactOnly: bool
  numFee: scalar (string/number/bool/null — see PHP expression)
  install: scalar (string/number/bool/null — see PHP expression)
  rate: scalar (string/number/bool/null — see PHP expression)
  vat: scalar (string/number/bool/null — see PHP expression)
  minRech: scalar (string/number/bool/null — see PHP expression)
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: scalar (string/number/bool/null — see PHP expression)
  late: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
  isFeatured: scalar (string/number/bool/null — see PHP expression)
}
```
- `packs` (server; JSX, default `[]`) — PHP: `CallMinutePack::orderBy('sort')->orderBy('amount')->get() ->map(fn (CallMinutePack $p) => [ 'id' => $p->id, 'name' => $p->name, 'amount' => (float) $p->amount, 'isFeatured' => (bool) $p->is_featured, 'isActive' => (bool) $p->is_active, ])-…`

```
packs: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  amount: number
  isFeatured: bool
  isActive: bool
  numFee: scalar (string/number/bool/null — see PHP expression)
  install: scalar (string/number/bool/null — see PHP expression)
  rate: scalar (string/number/bool/null — see PHP expression)
  vat: scalar (string/number/bool/null — see PHP expression)
  minRech: scalar (string/number/bool/null — see PHP expression)
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: scalar (string/number/bool/null — see PHP expression)
  late: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  staffLimit: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Sellers`

- File: `resources/js/Pages/Platform/CallCenter/Sellers.jsx` · default export `Sellers`
- Rendered by: `CallCenterAdminController@sellers` — `app/Http/Controllers/CallCenterAdminController.php:83` · props expression: `$this->common() + [ 'sellers' => $this->admin->sellers(), 'packages' => CallPackage::orderBy('sort')->orderBy('id')->get() ->map(fn (CallPackage $p) => [ 'id' …`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/sellers` | `platform.callCenter.sellers` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `sellers` (server; JSX, default `[]`) — PHP: `$this->admin->sellers()`

```
sellers: array of {
  id: number
  shop: string
  owner: string
  phone: string
  package: {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    price: number
    staffLimit: scalar (string/number/bool/null — see PHP expression)
  }
  mode: scalar (string/number/bool/null — see PHP expression)
  number: scalar (string/number/bool/null — see PHP expression)
  ext: scalar (string/number/bool/null — see PHP expression)
  requestedNumber: scalar (string/number/bool/null — see PHP expression)
  staff: number
  minutes: number
  ever: bool
  setup: array of bool
  setupComplete: bool
  state: bool
  late: number
  renewDays: number
  due: bool
  suspended: bool
  usage: {
    calls: number
    used: number
    notCalled: number
    latePct: number
  }
}
```
- `packages` (server; JSX, default `[]`) — PHP: `CallPackage::orderBy('sort')->orderBy('id')->get() ->map(fn (CallPackage $p) => [ 'id' => $p->id, 'name' => $p->name, 'price' => $p->price_monthly !== null ? (float) $p->price_monthly : null, 'staffLimit' => $p->staff_limit, ])->all()`

```
packages: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  staffLimit: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/CallCenter/Usage`

- File: `resources/js/Pages/Platform/CallCenter/Usage.jsx` · default export `Usage`
- Rendered by: `CallCenterAdminController@usage` — `app/Http/Controllers/CallCenterAdminController.php:297` · props expression: `$this->common() + $this->admin->usage($range)`
- Page-local partials included in the call tables: `resources/js/Pages/Platform/CallCenter/AdminShell.jsx`
- Note: `$this->admin->usage($range)` resolved from app/Services/CallCenter/CallAdminService.php::usage() return array
- Note: `$this->common()` resolved from app/Http/Controllers/CallCenterAdminController.php::common() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/call-center/usage-reports` | `platform.callCenter.usage` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `counts` (server; JSX, default `{}`) — PHP: `$this->admin->counts()`

```
counts: {
  pending: number
  leadsNew: number
}
```
- `settings` (server; JSX, default `{}`) — PHP: `$this->config->adminSettings()`

```
settings: {
  numFee: number
  install: number
  rate: number
  vat: number
  minRech: number
  bkash: scalar (string/number/bool/null — see PHP expression)
  nagad: scalar (string/number/bool/null — see PHP expression)
  shared: string
  late: number
}
```
- `range` (server; JSX, default `7`) — PHP: `$days`
- `rows` (server; JSX, default `[]`) — PHP: `$rows`

```
rows: array of scalar/object (row fields not read by name in JSX)
```
- `stats` (server; JSX, default `{}`) — PHP: `[ 'calls' => array_sum(array_column($rows, 'calls')), 'used' => array_sum(array_column($rows, 'used')), 'notCalled' => array_sum(array_column($rows, 'notCalled')), 'avgLate' => $rows ? (int) round(array_sum(array_column($rows, 'latePct')) …`

```
stats: {
  calls: scalar (string/number/bool/null — see PHP expression)
  used: scalar (string/number/bool/null — see PHP expression)
  notCalled: scalar (string/number/bool/null — see PHP expression)
  avgLate: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/admin/call-center/usage-reports'` | `platform.callCenter.usage` | `range` | `Platform/CallCenter/Usage.jsx:9` |

### `Platform/Claims`

- File: `resources/js/Pages/Platform/Claims.jsx` · default export `Claims`
- Rendered by: `PlatformController@claims` — `app/Http/Controllers/PlatformController.php:409` · props expression: `[ 'claims' => $claims->map(fn ($c) => $this->claimRow($c))->all(), 'counts' => [ 'pending_review' => $claims->where('status', 'pending_review')->count(), 'pend…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/claims` | `platform.claims` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `claims` (server; JSX) — PHP: `$claims->map(fn ($c) => $this->claimRow($c))->all()`

```
claims: array of {
  id: scalar (string/number/bool/null — see PHP expression)
}
```
- `counts` (server; JSX) — PHP: `[ 'pending_review' => $claims->where('status', 'pending_review')->count(), 'pending_payment' => $claims->where('status', 'pending_payment')->count(), 'approved' => $claims->where('status', 'approved')->count(), 'rejected' => $claims->where…`

```
counts: {
  pending_review: number
  pending_payment: number
  approved: number
  rejected: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Platform/Claims.jsx:18` — `admin_note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/admin/claims/${c.id}/approve`` | `platform.claims.approve` | — | `Platform/Claims.jsx:30` |
| `reject.post` | POST | ``/admin/claims/${c.id}/reject`` | `platform.claims.reject` | `preserveScroll` | `Platform/Claims.jsx:33` |

### `Platform/Dashboard`

> **IN SCOPE — the admin home.** Rich dummy data in `preview-data/platform.json`. Only the seller `Dashboard` is out of scope.

- File: `resources/js/Pages/Platform/Dashboard.jsx` · default export `SellerDashboard`
- Rendered by: `DashboardController@index` — `app/Http/Controllers/DashboardController.php:38` · props expression: `app(\App\Services\PlatformHomeService::class)->dashboardData()`
- Rendered by: `PlatformController@dashboard` — `app/Http/Controllers/PlatformController.php:43` · props expression: `app(\App\Services\PlatformHomeService::class)->dashboardData()`
- Note: `app(\App\Services\PlatformHomeService::class)->dashboardData()` resolved from app/Services/PlatformHomeService.php::dashboardData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/dashboard` | `dashboard` | ['auth', 'verified', 'totp'] | shop · dashboard · view |
| GET | `/admin` | `platform.dashboard` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `stats` (server; JSX) — PHP: `[ 'sellers' => $sellers->count(), 'active' => $sellers->where('status', 'active')->count(), 'expired' => $sellers->where('status', 'expired')->count(), 'income_total' => (float) $this->packagePayments()->sum('amount'), 'income_month' => $m…`

```
stats: {
  sellers: number
  active: number
  expired: number
  income_total: number
  income_month: number
  expiring_soon: number
  pending_approvals: number
  new_today: number
  orders_total: scalar (string/number/bool/null — see PHP expression)
  sales_total: number
  points_sold: number
}
```
- `sellers` (server) — PHP: `$sellers->all()`

```
sellers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  public_id: scalar (string/number/bool/null — see PHP expression)
  approval_status: string
  previously_rejected: bool
  status_note: scalar (string/number/bool/null — see PHP expression)
  approved_at: string
  owner_name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  email: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  joined: string
  package: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  status: bool
  expires_at: string
  days_left: number
  paid_total: number
  token_balance: number
  token_pack: scalar (string/number/bool/null — see PHP expression)
  token_until: string
  orders: number
  revenue: number
  customers: number
}
```
- `recentPayments` (server; JSX) — PHP: `$payments->map(fn ($p) => [ 'id' => $p->id, 'seller' => $p->business?->name, 'amount' => (float) $p->amount, 'method' => $p->method, 'note' => $p->note, 'when' => DhakaTime::fmt($p->paid_at, 'd M Y, h:i A'), ])->all()`

```
recentPayments: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  seller: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
  method: scalar (string/number/bool/null — see PHP expression)
  when: scalar (string/number/bool/null — see PHP expression)
}
```
- `topSellers` (server; JSX) — PHP: `$sellers->sortByDesc('revenue')->take(5)->values()->all()`

```
topSellers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  public_id: scalar (string/number/bool/null — see PHP expression)
  approval_status: string
  previously_rejected: bool
  status_note: scalar (string/number/bool/null — see PHP expression)
  approved_at: string
  owner_name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  email: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  joined: string
  package: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  status: bool
  expires_at: string
  days_left: number
  paid_total: number
  token_balance: number
  token_pack: scalar (string/number/bool/null — see PHP expression)
  token_until: string
  orders: number
  revenue: number
  customers: number
}
```
- `expiring` (server; JSX) — PHP: `$sellers->filter(fn ($s) => $s['status'] === 'active' && $s['days_left'] !== null && $s['days_left'] <= 7)->values()->all()`

```
expiring: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  package: scalar (string/number/bool/null — see PHP expression)
  expires_at: scalar (string/number/bool/null — see PHP expression)
  days_left: scalar (string/number/bool/null — see PHP expression)
}
```
- `packages` (server; JSX) — PHP: `PointPack::where('is_active', true)->orderBy('sort')->get()->map(fn ($p) => [ 'name' => $p->name, 'price' => (float) $p->price_bdt, 'sellers' => BusinessWallet::where('pack_id', $p->id)->count(), ])->all()`

```
packages: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  sellers: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Platform/SellerDetail`

- File: `resources/js/Pages/Platform/SellerDetail.jsx` · default export `SellerDetail`
- Rendered by: `PlatformController@sellerShow` — `app/Http/Controllers/PlatformController.php:140` · props expression: `[ 'seller' => $row, // M19: the "Package history" is the points purchase history — // pack purchases and the one-time onboarding fee (plus their // refunds), r…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/sellers/{business}` | `platform.seller` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `seller` (server; JSX) — PHP: `$row`

```
seller: {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  public_id: scalar (string/number/bool/null — see PHP expression)
  approval_status: string
  previously_rejected: bool
  status_note: scalar (string/number/bool/null — see PHP expression)
  approved_at: string
  owner_name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  email: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  joined: string
  package: scalar (string/number/bool/null — see PHP expression)
  package_price: number
  status: bool
  expires_at: string
  days_left: number
  paid_total: number
  token_balance: number
  token_pack: scalar (string/number/bool/null — see PHP expression)
  token_until: string
  orders: number
  revenue: number
  customers: number
}
```
- `purchaseHistory` (server; JSX, default `[]`) — PHP: `SellerPayment::where('business_id', $business->id) ->where(fn ($q) => $q->where('note', 'like', '%pack purchase%') ->orWhere('note', 'like', 'Onboarding fee%') ->orWhere('note', 'like', 'Refund — %')) ->latest('paid_at')->latest('id')->get…`

```
purchaseHistory: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  label: string
  amount: number
  method: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```
- `payments` (server; JSX) — PHP: `SellerPayment::where('business_id', $business->id)->latest('paid_at')->get() ->map(fn ($p) => ['id' => $p->id, 'amount' => (float) $p->amount, 'method' => $p->method, 'note' => $p->note, 'when' => DhakaTime::fmt($p->paid_at, 'd M Y, h:i A'…`

```
payments: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  amount: number
  method: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```
- `packages` (server; JSX) — PHP: `\App\Models\PointPack::where('is_active', true)->orderBy('sort')->get() ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'price' => (float) $p->price_bdt, 'credits' => (int) $p->credits, 'validity_type' => $p->validity_type])->all()`

```
packages: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  credits: number
  validity_type: scalar (string/number/bool/null — see PHP expression)
}
```
- `wallet` (server; JSX) — PHP: `(function () use ($business) { $w = \App\Models\BusinessWallet::where('business_id', $business->id)->first(); if (! $w) { return null; } return [ 'balance' => (int) $w->balance, 'pack' => $w->packName(), 'cycle_end' => $w->cycle_end?->form…`

```
wallet: {
  balance: number
  pack: scalar (string/number/bool/null — see PHP expression)
  cycle_end: string
  wallet_expires_at: string
  first_purchase_at: string
  refunded_at: string
  refund_eligible: bool
}
```
- `tokenLedger` (server; JSX) — PHP: `\App\Models\TokenLedger::where('business_id', $business->id)->latest('id')->limit(15)->get() ->map(fn ($r) => ['id' => $r->id, 'kind' => $r->kind, 'amount' => (int) $r->amount, 'balance_after' => (int) $r->balance_after, 'note' => $r->note…`

```
tokenLedger: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  kind: scalar (string/number/bool/null — see PHP expression)
  amount: number
  balance_after: number
  note: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```
- `claims` (server; JSX) — PHP: `\App\Models\SellerPaymentClaim::where('business_id', $business->id)->latest('id')->limit(10)->get() ->map(fn ($c) => $this->claimRow($c))->all()`

```
claims: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  business_id: number
  shop: scalar (string/number/bool/null — see PHP expression)
  kind: string
  call_minutes: number
  pack_name: scalar (string/number/bool/null — see PHP expression)
  pack_credits: number
  validity_type: scalar (string/number/bool/null — see PHP expression)
  amount_bdt: number
  onboarding_fee_bdt: number
  total_bdt: number
  method: scalar (string/number/bool/null — see PHP expression)
  sender_number: scalar (string/number/bool/null — see PHP expression)
  trx_id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  admin_note: scalar (string/number/bool/null — see PHP expression)
  current_balance: number
  seller_pending: bool
  when: string
  decided_at: string
}
```
- `customers` (server; JSX) — PHP: `$customers`

```
customers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  orders: number
  delivered: number
  spent: number
  last_order: string
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Platform/SellerDetail.jsx:11` — `admin_note`
- `resources/js/Pages/Platform/SellerDetail.jsx:42` — `status_note`
- `resources/js/Pages/Platform/SellerDetail.jsx:78` — `name`, `owner_name`, `phone`, `email`, `address`
- `resources/js/Pages/Platform/SellerDetail.jsx:79` — `package_id`, `amount`, `method`, `note`
- `resources/js/Pages/Platform/SellerDetail.jsx:80` — `amount`, `method`, `note`
- `resources/js/Pages/Platform/SellerDetail.jsx:81` — `amount`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/admin/claims/${c.id}/approve`` | `platform.claims.approve` | — | `Platform/SellerDetail.jsx:23` |
| `reject.post` | POST | ``/admin/claims/${c.id}/reject`` | `platform.claims.reject` | `preserveScroll` | `Platform/SellerDetail.jsx:26` |
| `router.post` | POST | ``/admin/sellers/${seller.id}/approve`` | `platform.seller.approve` | — | `Platform/SellerDetail.jsx:46` |
| `reject.post` | POST | ``/admin/sellers/${seller.id}/reject`` | `platform.seller.reject` | `preserveScroll` | `Platform/SellerDetail.jsx:49` |
| `profile.patch` | PATCH | ``/admin/sellers/${seller.id}`` | `platform.seller.update` | `preserveScroll` | `Platform/SellerDetail.jsx:83` |
| `sub.post` | POST | ``/admin/sellers/${seller.id}/subscribe`` | `platform.seller.subscribe` | `preserveScroll`, `onSuccess` | `Platform/SellerDetail.jsx:93` |
| `credit.post` | POST | ``/admin/sellers/${seller.id}/points`` | `platform.seller.points` | `preserveScroll`, `onSuccess` | `Platform/SellerDetail.jsx:95` |
| `pay.post` | POST | ``/admin/sellers/${seller.id}/payments`` | `platform.seller.payment` | `preserveScroll`, `onSuccess` | `Platform/SellerDetail.jsx:96` |
| `router.post` | POST | ``/admin/sellers/${seller.id}/refund-first-purchase`` | `platform.seller.refund` | — | `Platform/SellerDetail.jsx:97` |
| `router.post` | POST | ``/admin/sellers/${seller.id}/view`` | `platform.viewAs.enter` | — | `Platform/SellerDetail.jsx:110` |

### `Platform/Sellers`

- File: `resources/js/Pages/Platform/Sellers.jsx` · default export `Sellers`
- Rendered by: `PlatformController@sellers` — `app/Http/Controllers/PlatformController.php:53` · props expression: `[ 'sellers' => $sellers->all(), 'q' => $q, 'pendingApprovals' => Business::where('status', 'pending')->count(), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/sellers` | `platform.sellers` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `sellers` (server; JSX) — PHP: `$sellers->all()`

```
sellers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  joined: scalar (string/number/bool/null — see PHP expression)
  owner_name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  token_pack: scalar (string/number/bool/null — see PHP expression)
  token_until: scalar (string/number/bool/null — see PHP expression)
  token_balance: scalar (string/number/bool/null — see PHP expression)
  paid_total: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  revenue: scalar (string/number/bool/null — see PHP expression)
  customers: scalar (string/number/bool/null — see PHP expression)
}
```
- `q` (server; JSX) — PHP: `$q`
- `pendingApprovals` (server; JSX) — PHP: `Business::where('status', 'pending')->count()`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/admin/sellers'` | `platform.sellers` | `q` | `Platform/Sellers.jsx:10` |
| `router.post` | POST | ``/admin/sellers/${s.id}/view`` | `platform.viewAs.enter` | — | `Platform/Sellers.jsx:56` |

### `Platform/Storefronts`

- File: `resources/js/Pages/Platform/Storefronts.jsx` · default export `Storefronts`
- Rendered by: `PlatformStorefrontController@index` — `app/Http/Controllers/PlatformStorefrontController.php:54` · props expression: `[ 'storefronts' => $storefronts, 'reports' => $reports, 'activeDomains' => $this->svc->activeDomainCount(), 'domainCap' => $this->svc->domainCap(), 'domainWarn…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/admin/storefronts` | `platform.storefronts` | ['auth', 'verified', 'totp'] | platform · view |

**Props**

- `storefronts` (server; JSX) — PHP: `$storefronts`

```
storefronts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  shop: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: string
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  orders: number
  openReports: number
  adminNote: scalar (string/number/bool/null — see PHP expression)
}
```
- `reports` (server; JSX) — PHP: `$reports`

```
reports: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  shop: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
  contact: scalar (string/number/bool/null — see PHP expression)
  pageUrl: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  when: string
}
```
- `activeDomains` (server; JSX) — PHP: `$this->svc->activeDomainCount()`
- `domainCap` (server; JSX) — PHP: `$this->svc->domainCap()`
- `domainWarnAt` (server; JSX) — PHP: `$this->svc->domainWarnAt()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Platform/Storefronts.jsx:7` — `note`
- `resources/js/Pages/Platform/Storefronts.jsx:8` — `status`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/admin/storefronts/${takedown.id}/takedown`` | `platform.storefronts.takedown` | `note` | `Platform/Storefronts.jsx:13` |
| `router.post` | POST | ``/admin/storefronts/${s.id}/domain-added`` | `platform.storefronts.domainAdded` | — | `Platform/Storefronts.jsx:41` |
| `router.post` | POST | ``/admin/storefronts/${s.id}/restore`` | `platform.storefronts.restore` | — | `Platform/Storefronts.jsx:44` |
| `router.post` | POST | ``/admin/storefronts/reports/${r.id}/resolve`` | `platform.storefronts.reports.resolve` | `status` | `Platform/Storefronts.jsx:67` |
| `router.post` | POST | ``/admin/storefronts/reports/${r.id}/resolve`` | `platform.storefronts.reports.resolve` | `status` | `Platform/Storefronts.jsx:68` |


## Pos

### `Pos/Index`

- File: `resources/js/Pages/Pos/Index.jsx` · default export `Index`
- Rendered by: `PosController@index` — `app/Http/Controllers/PosController.php:91` · props expression: `[ 'products' => $products, 'paymentMethods' => self::PAYMENT_METHODS, 'today' => [ 'count' => (clone $today)->count(), 'total' => (float) (clone $today)->sum('…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/pos` | `pos.index` | ['auth', 'verified', 'totp'] | shop · orders · view |

**Props**

- `products` (server; JSX, default `[]`) — PHP: `$products`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: string
  sku: scalar (string/number/bool/null — see PHP expression)
  barcode: scalar (string/number/bool/null — see PHP expression)
  price: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
  available: scalar (string/number/bool/null — see PHP expression)
  variants: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    price: scalar (string/number/bool/null — see PHP expression)
    available: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `paymentMethods` (server; JSX, default `[]`) — PHP: `self::PAYMENT_METHODS`

```
paymentMethods: array of scalar/object (row fields not read by name in JSX)
```
- `today` (server; JSX, default `{ count: 0, total: 0 }`) — PHP: `[ 'count' => (clone $today)->count(), 'total' => (float) (clone $today)->sum('grand_total'), ]`

```
today: {
  count: number
  total: number
}
```
- `recent` (server; JSX, default `[]`) — PHP: `$recent`

```
recent: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  invoice: scalar (string/number/bool/null — see PHP expression)
  total: number
  items: number
  at: string
}
```
- `sale` (server; JSX, default `null`) — PHP: `$sale`

```
sale: {
  invoice: scalar (string/number/bool/null — see PHP expression)
  items: scalar (string/number/bool/null — see PHP expression)
  total: scalar (string/number/bool/null — see PHP expression)
  id: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Pos/Index.jsx:23` — `items`, `discount`, `payment_method`, `customer_name`, `customer_phone`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/pos'` | `pos.store` | `onSuccess` | `Pos/Index.jsx:143` |


## Profile

### `Profile/Edit`

- File: `resources/js/Pages/Profile/Edit.jsx` · default export `Edit`
- Rendered by: `ProfileController@edit` — `app/Http/Controllers/ProfileController.php:23` · props expression: `[ 'mustVerifyEmail' => $user instanceof MustVerifyEmail, 'status' => session('status'), // Read-only account facts shown on the profile page: the // user's own…`
- Page-local partials included in the call tables: `resources/js/Pages/Profile/Partials/DeleteUserForm.jsx`, `resources/js/Pages/Profile/Partials/UpdatePasswordForm.jsx`, `resources/js/Pages/Profile/Partials/UpdateProfileInformationForm.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/profile` | `profile.edit` | 'auth' | account · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `'roleLabel' => $user->is_platform_admin`

**Props**

- `mustVerifyEmail` (server; JSX) — PHP: `$user instanceof MustVerifyEmail`
- `status` (server; JSX) — PHP: `session('status')`
- `shopName` (server; JSX) — PHP: `$user->business?->name`
- `roleLabel` (server; JSX) — PHP: `$user->is_platform_admin ? 'Platform Admin' : (\App\Support\Permissions::roles()[$user->role] ?? $user->role)`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Profile/Partials/DeleteUserForm.jsx:17` — `password`
- `resources/js/Pages/Profile/Partials/UpdatePasswordForm.jsx:17` — `current_password`, `password`, `password_confirmation`
- `resources/js/Pages/Profile/Partials/UpdateProfileInformationForm.jsx:13` — `name`, `email`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `useForm.put` | PUT | `route('password.update')` | `password.update` | — | `Profile/Partials/UpdatePasswordForm.jsx:26` |
| `useForm.patch` | PATCH | `route('profile.update')` | `profile.update` | — | `Profile/Partials/UpdateProfileInformationForm.jsx:21` |
| `Link` | POST | `route('verification.send')` | `verification.send` | — | `Profile/Partials/UpdateProfileInformationForm.jsx:85` |


## Purchase

### `Purchase/Create`

- File: `resources/js/Pages/Purchase/Create.jsx` · default export `Create`
- Rendered by: `PurchaseController@create` — `app/Http/Controllers/PurchaseController.php:273` · props expression: `[ 'products' => $this->productOptions($biz), 'suppliers' => $this->supplierOptions($biz), 'today' => $this->today(), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases/create` | `purchases.create` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Props**

- `products` (server; JSX) — PHP: `$this->productOptions($biz)`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  reserved_qty: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
  alert_qty: scalar (string/number/bool/null — see PHP expression)
}
```
- `suppliers` (server; JSX) — PHP: `$this->supplierOptions($biz)`

```
suppliers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
}
```
- `today` (server; JSX) — PHP: `$this->today()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/Create.jsx:17` — `supplier_id`, `date`, `note`, `tags`
- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/purchases'` | `purchases.store` | `forceFormData` | `Purchase/Create.jsx:24` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Dashboard`

- File: `resources/js/Pages/Purchase/Dashboard.jsx` · default export `Dashboard`
- Rendered by: `PurchaseController@dashboard` — `app/Http/Controllers/PurchaseController.php:149` · props expression: `[ 'rightNow' => [ 'owed' => $this->svc->totalDue($biz), 'overdue' => $overdue['amount'], 'overdueSuppliers' => $overdue['suppliers'], 'goodsNotReceived' => $th…`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchase` | `purchase.dashboard` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Props**

- `rightNow` (server; JSX) — PHP: `[ 'owed' => $this->svc->totalDue($biz), 'overdue' => $overdue['amount'], 'overdueSuppliers' => $overdue['suppliers'], 'goodsNotReceived' => $this->svc->toReceiveLineCount($biz), 'goodsNotReceivedValue' => $this->svc->notReceivedValue($biz)…`

```
rightNow: {
  owed: number
  overdue: scalar (string/number/bool/null — see PHP expression)
  overdueSuppliers: scalar (string/number/bool/null — see PHP expression)
  goodsNotReceived: number
  goodsNotReceivedValue: number
  lowStock: number
}
```
- `periodKey` (server; JSX) — PHP: `$period`
- `supplierFilter` (server; JSX) — PHP: `$supplierId`
- `suppliers` (server; JSX) — PHP: `$this->supplierOptions($biz)`

```
suppliers: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
}
```
- `period` (server; JSX) — PHP: `[ 'purchased' => round((float) $bills->sum('total'), 2), 'purchasesCount' => $bills->count(), 'paid' => round($paidOnPeriod, 2), 'receivedValue' => $receivedValue, ]`

```
period: {
  purchased: number
  purchasesCount: number
  paid: number
  receivedValue: number
}
```
- `topSuppliers` (server; JSX) — PHP: `$topSuppliers`

```
topSuppliers: array of {
  id: number
  name: scalar (string/number/bool/null — see PHP expression)
  amount: number
  purchases: number
}
```
- `mostBought` (server; JSX) — PHP: `$mostBought`

```
mostBought: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  qty: number
  amount: number
}
```
- `months` (server; JSX) — PHP: `$months`

```
months: array of {
  label: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
}
```
- `recent` (server; JSX) — PHP: `$recent`

```
recent: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  title: string
  date: string
  amount: number
  status: scalar (string/number/bool/null — see PHP expression)
}
```
- `overdueRows` (server; JSX) — PHP: `$overdueRows`

```
overdueRows: array of {
  supplier_id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  overdue: scalar (string/number/bool/null — see PHP expression)
  bills: scalar (string/number/bool/null — see PHP expression)
  oldest_due_date: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/purchase'` | `purchase.dashboard` | `period`, `supplier`, `...patch` | `Purchase/Dashboard.jsx:12` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Index`

- File: `resources/js/Pages/Purchase/Index.jsx` · default export `Index`
- Rendered by: `PurchaseController@index` — `app/Http/Controllers/PurchaseController.php:228` · props expression: `$props`
- Rendered by: `PurchaseController@index` — `app/Http/Controllers/PurchaseController.php:266` · props expression: `$props`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases` | `purchases.index` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Props**

- `tab` (server; JSX) — PHP: `$tab`
- `q` (server; JSX) — PHP: `$q`
- `counts` (server; JSX) — PHP: `$counts`

```
counts: {
  all: number
  receive: number
  pay: number
  payDue: number
  quick: number
}
```
- `accounts` (server; JSX) — PHP: `$this->accounts($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
}
```
- `rows` (server; JSX) — PHP: `collect($page->items())->map(function (Purchase $p) use ($dueById) { $due = $p->kind === 'bill' ? (float) ($dueById[$p->id]->due_amount ?? 0) : 0.0; $paid = $p->kind === 'bill' && $due <= 0 && (float) $p->total > 0; return [ 'id' => $p->id…`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  kind: scalar (string/number/bool/null — see PHP expression)
  supplier: {
    name: scalar (string/number/bool/null — see PHP expression)
    phone: scalar (string/number/bool/null — see PHP expression)
  }
  items: string
  amount: number
  due: number
  paid: bool
  status: scalar (string/number/bool/null — see PHP expression)
  can_receive: bool
  can_pay: bool
  can_delete: bool
}
```
- `lineRows` (server; JSX) — PHP: `collect($items->items())->map(function (PurchaseItem $i) { $ordered = $i->purchase->date; return [ 'item_id' => $i->id, 'purchase_id' => $i->purchase_id, 'ordered_on' => $ordered->toDateString(), 'waiting_days' => (int) $ordered->diffInDay…`

```
lineRows: array of {
  item_id: scalar (string/number/bool/null — see PHP expression)
  purchase_id: scalar (string/number/bool/null — see PHP expression)
  ordered_on: string
  waiting_days: number
  supplier: bool
  quick: bool
  product: scalar (string/number/bool/null — see PHP expression)
  ordered: scalar (string/number/bool/null — see PHP expression)
  received: scalar (string/number/bool/null — see PHP expression)
  damaged: scalar (string/number/bool/null — see PHP expression)
  left: scalar (string/number/bool/null — see PHP expression)
  status: string
}
```
- `pager` (server; JSX) — PHP: `['page' => $page->currentPage(), 'pages' => $page->lastPage(), 'total' => $page->total()]`

```
pager: {
  page: number
  pages: number
  total: number
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/purchases'` | `purchases.index` | `tab`, `q`, `...patch` | `Purchase/Index.jsx:13` |
| `router.delete` | DELETE | ``/purchases/${row.id}`` | `purchases.destroy` | `preserveScroll` | `Purchase/Index.jsx:24` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/QuickStock`

- File: `resources/js/Pages/Purchase/QuickStock.jsx` · default export `QuickStock`
- Rendered by: `PurchaseController@quickForm` — `app/Http/Controllers/PurchaseController.php:322` · props expression: `[ 'products' => $this->productOptions($biz), 'today' => $this->today(), ]`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases/quick` | `purchases.quick` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Props**

- `products` (server; JSX) — PHP: `$this->productOptions($biz)`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  cost: scalar (string/number/bool/null — see PHP expression)
  stock_qty: scalar (string/number/bool/null — see PHP expression)
  reserved_qty: scalar (string/number/bool/null — see PHP expression)
  image: scalar (string/number/bool/null — see PHP expression)
  alert_qty: scalar (string/number/bool/null — see PHP expression)
}
```
- `today` (server; JSX) — PHP: `$this->today()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/QuickStock.jsx:12` — `date`, `note`
- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/purchases/quick'` | `purchases.quick.store` | — | `Purchase/QuickStock.jsx:18` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Receive`

- File: `resources/js/Pages/Purchase/Receive.jsx` · default export `Receive`
- Rendered by: `PurchaseController@receiveForm` — `app/Http/Controllers/PurchaseController.php:417` · props expression: `[ 'purchase' => [ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'supplier' => $purchase->supplier?->name ?? '', 'items' => $purchase->items…`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases/{purchase}/receive` | `purchases.receive` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($purchase->business_id === $biz, 404);`

**Props**

- `purchase` (server; JSX) — PHP: `[ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'supplier' => $purchase->supplier?->name ?? '', 'items' => $purchase->items->map(fn (PurchaseItem $i) => [ 'id' => $i->id, 'product' => $i->product?->name ?? '', 'ordered'…`

```
purchase: {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  supplier: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    product: scalar (string/number/bool/null — see PHP expression)
    ordered: scalar (string/number/bool/null — see PHP expression)
    received: scalar (string/number/bool/null — see PHP expression)
    damaged: scalar (string/number/bool/null — see PHP expression)
    left: scalar (string/number/bool/null — see PHP expression)
  }
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/Receive.jsx:14` — `lines`
- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | ``/purchases/${purchase.id}/receive`` | `purchases.receive.store` | — | `Purchase/Receive.jsx:30` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Show`

- File: `resources/js/Pages/Purchase/Show.jsx` · default export `Show`
- Rendered by: `PurchaseController@show` — `app/Http/Controllers/PurchaseController.php:354` · props expression: `[ 'purchase' => [ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'kind' => $purchase->kind, 'note' => $purchase->note, 'tags' => $purchase->…`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases/{purchase}` | `purchases.show` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($purchase->business_id === $biz, 404);`

**Props**

- `purchase` (server; JSX) — PHP: `[ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'kind' => $purchase->kind, 'note' => $purchase->note, 'tags' => $purchase->tags, 'supplier' => $purchase->supplier ? ['name' => $purchase->supplier->name, 'phone' => $purc…`

```
purchase: {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  kind: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  tags: scalar (string/number/bool/null — see PHP expression)
  supplier: {
    name: scalar (string/number/bool/null — see PHP expression)
    phone: scalar (string/number/bool/null — see PHP expression)
  }
  total: number
  paid: scalar (string/number/bool/null — see PHP expression)
  due: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    product: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    ordered: scalar (string/number/bool/null — see PHP expression)
    received: scalar (string/number/bool/null — see PHP expression)
    damaged: scalar (string/number/bool/null — see PHP expression)
    left: scalar (string/number/bool/null — see PHP expression)
    unit_cost: number
    line_total: scalar (string/number/bool/null — see PHP expression)
  }
  payments: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    amount: number
    date: string
  }
  attachments: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    url: string
  }
}
```
- `accounts` (server; JSX) — PHP: `$this->accounts($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Suppliers`

- File: `resources/js/Pages/Purchase/Suppliers.jsx` · default export `Suppliers`
- Rendered by: `PurchaseController@suppliers` — `app/Http/Controllers/PurchaseController.php:560` · props expression: `[ 'tab' => $tab, 'q' => $q, 'stats' => [ 'overdueSuppliers' => $overdue['suppliers'], 'overdueAmount' => $overdue['amount'], 'reorderCount' => $reorder->count(…`
- Page-local partials included in the call tables: `resources/js/Pages/Purchase/shared.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/suppliers` | `suppliers.index` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Props**

- `tab` (server; JSX) — PHP: `$tab`
- `q` (server; JSX) — PHP: `$q`
- `stats` (server; JSX) — PHP: `[ 'overdueSuppliers' => $overdue['suppliers'], 'overdueAmount' => $overdue['amount'], 'reorderCount' => $reorder->count(), 'totalDue' => $this->svc->totalDue($biz), 'suppliersWithDue' => collect($summaries)->where('due', '>', 0)->count(), ]`

```
stats: {
  overdueSuppliers: scalar (string/number/bool/null — see PHP expression)
  overdueAmount: scalar (string/number/bool/null — see PHP expression)
  reorderCount: number
  totalDue: number
  suppliersWithDue: number
}
```
- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  initials: scalar (string/number/bool/null — see PHP expression)
  phone: scalar (string/number/bool/null — see PHP expression)
  email: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
  note: scalar (string/number/bool/null — see PHP expression)
  terms_days: number
  purchases: scalar (string/number/bool/null — see PHP expression)
  total_purchased: scalar (string/number/bool/null — see PHP expression)
  credit: scalar (string/number/bool/null — see PHP expression)
  due: scalar (string/number/bool/null — see PHP expression)
  bills_due: scalar (string/number/bool/null — see PHP expression)
  overdue: scalar (string/number/bool/null — see PHP expression)
  oldest_due_date: scalar (string/number/bool/null — see PHP expression)
  last_purchase: scalar (string/number/bool/null — see PHP expression)
  last_activity: scalar (string/number/bool/null — see PHP expression)
  has_purchases: scalar (string/number/bool/null — see PHP expression)
}
```
- `reorderRows` (server; JSX) — PHP: `$reorderRows`

```
reorderRows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  sku: scalar (string/number/bool/null — see PHP expression)
  stock: number
  alert_qty: number
  supplier: scalar (string/number/bool/null — see PHP expression)
  last_cost: number
  suggested: scalar (string/number/bool/null — see PHP expression)
}
```
- `reportRows` (server; JSX) — PHP: `$reportRows`

```
reportRows: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  purchased: scalar (string/number/bool/null — see PHP expression)
  paid: scalar (string/number/bool/null — see PHP expression)
  credit: scalar (string/number/bool/null — see PHP expression)
  due: scalar (string/number/bool/null — see PHP expression)
}
```
- `reportFrom` (server; JSX) — PHP: `$from`
- `reportTo` (server; JSX) — PHP: `$to`
- `accounts` (server; JSX) — PHP: `$this->accounts($biz)`

```
accounts: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  type: scalar (string/number/bool/null — see PHP expression)
}
```
- `today` (server; JSX) — PHP: `$this->today()`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Purchase/Suppliers.jsx:12` — `name`, `phone`, `email`, `address`, `terms_days`, `note`
- `resources/js/Pages/Purchase/shared.jsx:125` — `amount`, `account_id`, `date`, `note`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.patch` | PATCH | ``/suppliers/${supplier.id}`` | `suppliers.update` | `onSuccess` | `Purchase/Suppliers.jsx:18` |
| `form.post` | POST | `'/suppliers'` | `suppliers.store` | `onSuccess` | `Purchase/Suppliers.jsx:19` |
| `router.get` | GET | `'/suppliers'` | `suppliers.index` | `tab`, `q`, `from`, `to`, `...patch` | `Purchase/Suppliers.jsx:55` |
| `router.delete` | DELETE | ``/suppliers/${row.id}`` | `suppliers.destroy` | `preserveScroll` | `Purchase/Suppliers.jsx:59` |
| `form.post` | POST | `action` | — | `onSuccess` | `Purchase/shared.jsx:131` |

### `Purchase/Voucher`

- File: `resources/js/Pages/Purchase/Voucher.jsx` · default export `Voucher`
- Rendered by: `PurchaseController@voucher` — `app/Http/Controllers/PurchaseController.php:392` · props expression: `[ 'purchase' => [ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'supplier' => $purchase->supplier ? ['name' => $purchase->supplier->name, '…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/purchases/{purchase}/voucher` | `purchases.voucher` | ['auth', 'verified', 'totp'] | shop · purchase · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($purchase->business_id === $biz, 404);`

**Props**

- `purchase` (server; JSX) — PHP: `[ 'id' => $purchase->id, 'date' => $purchase->date->toDateString(), 'supplier' => $purchase->supplier ? ['name' => $purchase->supplier->name, 'phone' => $purchase->supplier->phone] : null, 'total' => (float) $purchase->total, 'paid' => $pu…`

```
purchase: {
  id: scalar (string/number/bool/null — see PHP expression)
  date: string
  supplier: {
    name: scalar (string/number/bool/null — see PHP expression)
    phone: scalar (string/number/bool/null — see PHP expression)
  }
  total: number
  paid: scalar (string/number/bool/null — see PHP expression)
  due: scalar (string/number/bool/null — see PHP expression)
  items: array of {
    product: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
    received: scalar (string/number/bool/null — see PHP expression)
    unit_cost: number
    line_total: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `shop` (server; JSX) — PHP: `[ 'name' => $settings->shopName($biz), 'mobile' => $settings->shopContact($biz, 'mobile'), 'address' => $settings->shopContact($biz, 'address'), ]`

```
shop: {
  name: scalar (string/number/bool/null — see PHP expression)
  mobile: scalar (string/number/bool/null — see PHP expression)
  address: scalar (string/number/bool/null — see PHP expression)
}
```
- `template` (server; JSX) — PHP: `(string) $settings->bizGet($biz, "invoice.{$biz}.purchase_voucher_template", 'invoice.purchase_voucher_template', 'a4')`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).


## Reports

### `Reports/Call`

- File: `resources/js/Pages/Reports/Call.jsx` · default export `Call`
- Rendered by: `ReportsController@call` — `app/Http/Controllers/ReportsController.php:325` · props expression: `['preset' => $preset] + $this->callData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->callData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::callData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/call` | `reports.call` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `kpis` (server; JSX) — PHP: `['total' => $total, 'answered_pct' => $this->pct($logs->where('outcome', 'verified')->count(), $total), 'orders' => $linked->count(), 'avg' => $avgText]`

```
kpis: {
  total: number
  answered_pct: number
  orders: number
  avg: scalar (string/number/bool/null — see PHP expression)
}
```
- `best_slot` (server; JSX) — PHP: `$bestSlot`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Courier`

- File: `resources/js/Pages/Reports/Courier.jsx` · default export `Courier`
- Rendered by: `ReportsController@courier` — `app/Http/Controllers/ReportsController.php:223` · props expression: `['preset' => $preset, 'word' => $this->periodWord($preset)] + $this->courierData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->courierData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::courierData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/courier` | `reports.courier` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `word` (server; JSX) — PHP: `$this->periodWord($preset)`
- `courier` (server) — PHP: `$name`
- `sent` (server) — PHP: `$sent`
- `delivered_pct` (server) — PHP: `$this->pct($del, $sent)`
- `return_pct` (server) — PHP: `$this->pct($ret, $sent)`
- `avg_days` (server) — PHP: `$days ? round(array_sum($days) / count($days), 1) : null`
- `rows` (JSX)

```
rows: array of {
  courier: scalar (string/number/bool/null — see PHP expression)
  sent: scalar (string/number/bool/null — see PHP expression)
  delivered_pct: scalar (string/number/bool/null — see PHP expression)
  return_pct: scalar (string/number/bool/null — see PHP expression)
  avg_days: scalar (string/number/bool/null — see PHP expression)
}
```
- `best` (JSX)

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Customer`

- File: `resources/js/Pages/Reports/Customer.jsx` · default export `Customer`
- Rendered by: `ReportsController@customer` — `app/Http/Controllers/ReportsController.php:365` · props expression: `['preset' => $preset] + $this->customerData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->customerData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::customerData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/customer` | `reports.customer` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `kpis` (server; JSX) — PHP: `[ 'total' => Customer::where('business_id', $biz)->count(), 'new' => Customer::where('business_id', $biz)->whereBetween('created_at', [$from, $to])->count(), 'repeat_pct' => $this->pct($repeat, max($withOrders, 1)), 'avg_value' => $periodO…`

```
kpis: {
  total: number
  new: number
  repeat_pct: number
  avg_value: array of scalar/object (row fields not read by name in JSX)
}
```
- `rows` (server; JSX) — PHP: `$top`

```
rows: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  spent: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Employee`

- File: `resources/js/Pages/Reports/Employee.jsx` · default export `Employee`
- Rendered by: `ReportsController@employee` — `app/Http/Controllers/ReportsController.php:289` · props expression: `['preset' => $preset] + $this->employeeData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->employeeData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::employeeData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/employee` | `reports.employee` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `name` (server) — PHP: `$u->name`
- `processed` (server) — PHP: `$n`
- `delivered_pct` (server) — PHP: `$n ? $this->pct($g->where('status', 'Delivered')->count(), $n) : null`
- `return_pct` (server) — PHP: `$n ? $this->pct($g->where('status', 'Returned')->count(), $n) : null`
- `rows` (JSX)

```
rows: array of {
  name: scalar (string/number/bool/null — see PHP expression)
  processed: scalar (string/number/bool/null — see PHP expression)
  delivered_pct: scalar (string/number/bool/null — see PHP expression)
  return_pct: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Limits`

- File: `resources/js/Pages/Reports/Limits.jsx` · default export `Limits`
- Rendered by: `ReportsController@limits` — `app/Http/Controllers/ReportsController.php:372` · no props argument

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/limits` | `reports.limits` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

No page props. Shared props only (see Global contract).

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Reports/Order`

- File: `resources/js/Pages/Reports/Order.jsx` · default export `Order`
- Rendered by: `ReportsController@order` — `app/Http/Controllers/ReportsController.php:173` · props expression: `['preset' => $preset] + $this->orderData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->orderData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::orderData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/order` | `reports.order` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `source` (server) — PHP: `$labels[$code] ?? $code`
- `orders` (server) — PHP: `$total`
- `delivered_pct` (server) — PHP: `$this->pct($del, $total)`
- `returned_pct` (server) — PHP: `$this->pct($ret, $total)`
- `sales` (server) — PHP: `round($g->where('status', 'Delivered')->sum('grand_total'), 2)`
- `kpis` (JSX)

```
kpis: {
  total: scalar (string/number/bool/null — see PHP expression)
  delivered_pct: scalar (string/number/bool/null — see PHP expression)
  returned_pct: scalar (string/number/bool/null — see PHP expression)
  cancelled_pct: scalar (string/number/bool/null — see PHP expression)
}
```
- `rows` (JSX)

```
rows: array of {
  source: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  delivered_pct: scalar (string/number/bool/null — see PHP expression)
  returned_pct: scalar (string/number/bool/null — see PHP expression)
  sales: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Pl`

- File: `resources/js/Pages/Reports/Pl.jsx` · default export `Pl`
- Rendered by: `ReportsController@pl` — `app/Http/Controllers/ReportsController.php:130` · props expression: `['preset' => $preset] + $this->plData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->plData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::plData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports` | `reports.pl` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `kpis` (server; JSX) — PHP: `[ 'sales' => (float) $f['revenue'], 'profit' => (float) $f['profit'], 'margin' => (float) $f['revenue'] > 0 ? (int) round((float) $f['profit'] / (float) $f['revenue'] * 100) : 0, 'per_order' => $deliveredCount > 0 ? round((float) $f['profi…`

```
kpis: {
  sales: number
  profit: number
  margin: number
  per_order: number
}
```
- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  label: scalar (string/number/bool/null — see PHP expression)
  amount: number
  total: scalar (string/number/bool/null — see PHP expression)
}
```
- `estimate_enabled` (server; JSX) — PHP: `$estimateEnabled`
- `estimate` (server; JSX) — PHP: `$estimate`

```
estimate: {
  orders: scalar (string/number/bool/null — see PHP expression)
  rate: scalar (string/number/bool/null — see PHP expression)
  amount: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/reports/pl/estimate'` | `reports.pl.estimate` | `enabled` | `Reports/Pl.jsx:9` |
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |

### `Reports/Product`

- File: `resources/js/Pages/Reports/Product.jsx` · default export `Product`
- Rendered by: `ReportsController@product` — `app/Http/Controllers/ReportsController.php:259` · props expression: `['preset' => $preset] + $this->productData($this->biz($request), $from, $to)`
- Page-local partials included in the call tables: `resources/js/Pages/Reports/parts.jsx`
- Note: `$this->productData($this->biz($request), $from, $to)` resolved from app/Http/Controllers/ReportsController.php::productData() return array

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/reports/product` | `reports.product` | ['auth', 'verified', 'totp'] | shop · reports · view |

**Props**

- `preset` (server; JSX) — PHP: `$preset`
- `rows` (server; JSX) — PHP: `$rows`

```
rows: array of {
  product: scalar (string/number/bool/null — see PHP expression)
  qty: scalar (string/number/bool/null — see PHP expression)
  revenue: scalar (string/number/bool/null — see PHP expression)
  profit: scalar (string/number/bool/null — see PHP expression)
  margin: scalar (string/number/bool/null — see PHP expression)
}
```
- `worst` (server; JSX) — PHP: `$worst && $worst['margin'] < 20 ? $worst['product'] : null`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `base` | — | `preset` | `Reports/parts.jsx:16` |


## Settings

### `Settings/Index`

- File: `resources/js/Pages/Settings/Index.jsx` · default export `SettingsIndex`
- Rendered by: `SettingsController@index` — `app/Http/Controllers/SettingsController.php:98` · props expression: `[ 'home' => $homeStats, // False only for a platform admin outside view-as: there is // no shop in scope, so every shop-scoped group/tab renders // the "belong…`
- Page-local partials included in the call tables: `resources/js/Pages/Settings/CourierSettings.jsx`, `resources/js/Pages/Settings/PixelSettings.jsx`, `resources/js/Pages/Ads/ConnectHelp.jsx`, `resources/js/Pages/Settings/PaymentGatewayForm.jsx`, `resources/js/Pages/Settings/StaffRoles.jsx`
- Shared props read directly in this file: `viewAs`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/settings` | `settings` | ['auth', 'verified', 'totp'] | shop · settings · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `$isPlatform = (bool) ($request->user()?->is_platform_admin);`
- `'isPlatform' => (bool) ($request->user()?->is_platform_admin),`
- `'packagesData' => ($request->user()?->is_platform_admin && ! $viewing) ? [`
- `'platformPaymentGateway' => ($request->user()?->is_platform_admin && ! $viewing)`

**Props**

- `home` (server; JSX, default `null`) — PHP: `$homeStats`

```
home: {
  checks: array of {
    label: string
    done: bool
  }
  cards: array of {
    label: string
    value: {
      auto: string
      draft: string
      off: string
    }
    pill: string
  }
}
```
- `hasShop` (server; JSX, default `true`) — PHP: `$biz > 0`
- `integration` (server; JSX, default `null`) — PHP: `[ 'endpoint' => url('/api/external/v1/orders'), 'api_key' => $apiKey ? ['last4' => (string) $apiKey->last4, 'label' => (string) $apiKey->label, 'last_used_at' => DhakaTime::fmt($apiKey->last_used_at, 'd M Y, h:i A')] : null, ]`

```
integration: {
  endpoint: scalar (string/number/bool/null — see PHP expression)
  api_key: {
    last4: string
    label: string
    last_used_at: string
  }
}
```
- `woo` (server; JSX, default `null`) — PHP: `$wooSummary`

```
woo: array of scalar/object (row fields not read by name in JSX)
```
- `pixel` (server; JSX, default `null`) — PHP: `$biz > 0 ? app(\App\Services\PixelService::class)->view($biz) : null`

```
pixel: array of scalar/object (row fields not read by name in JSX)
```
- `group` (server; JSX as `initial`, default `'home'`) — PHP: `$request->query('group', 'home')`
- `couriers` (server; JSX) — PHP: `[ 'methods' => \App\Models\CourierMethod::where('business_id', $biz)->with('pickupStores')->orderBy('name')->get() ->map(fn ($m) => \App\Http\Controllers\CourierSettingsController::methodView($m, false))->all(), 'rules' => \App\Models\Cour…`

```
couriers: {
  methods: array of scalar/object (row fields not read by name in JSX)
  rules: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    scope: scalar (string/number/bool/null — see PHP expression)
    product_id: scalar (string/number/bool/null — see PHP expression)
    category: scalar (string/number/bool/null — see PHP expression)
    district: scalar (string/number/bool/null — see PHP expression)
    area: scalar (string/number/bool/null — see PHP expression)
    method_id: scalar (string/number/bool/null — see PHP expression)
    method_label: scalar (string/number/bool/null — see PHP expression)
    priority: scalar (string/number/bool/null — see PHP expression)
  }
  products: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    sku: scalar (string/number/bool/null — see PHP expression)
  }
}
```
- `autoApprove` (server; JSX, default `null`) — PHP: `[ 'enabled' => (bool) $this->settings->bizGet($biz, "orders.{$biz}.auto_approve_enabled", 'orders.auto_approve_enabled', true), 'threshold' => (int) $this->settings->bizGet($biz, "orders.{$biz}.auto_approve_threshold", 'orders.auto_approve…`

```
autoApprove: {
  enabled: bool
  threshold: number
}
```
- `orderArchive` (server; JSX, default `null`) — PHP: `$biz > 0 ? app(\App\Services\OrderArchiveService::class)->config($biz) : ['enabled' => true, 'days' => 30]`

```
orderArchive: {
  enabled: bool
  days: scalar (string/number/bool/null — see PHP expression)
}
```
- `ai` (server; JSX) — PHP: `[ 'rules' => \App\Models\AiRule::where('business_id', $biz)->orderBy('id')->get() ->map(fn ($r) => ['id' => $r->id, 'name' => $r->name, 'trigger_type' => $r->trigger_type, 'match_text' => $r->match_text, 'action' => $r->action, 'reply_temp…`

```
ai: {
  rules: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    trigger_type: scalar (string/number/bool/null — see PHP expression)
    match_text: scalar (string/number/bool/null — see PHP expression)
    action: scalar (string/number/bool/null — see PHP expression)
    reply_template: scalar (string/number/bool/null — see PHP expression)
    channel: scalar (string/number/bool/null — see PHP expression)
    active: bool
  }
  autonomy: {
    facebook: string
    whatsapp: string
    instagram: string
    comment: string
    panic: bool
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
  }
  talker: {
    enabled: bool
    normal_provider: string
    normal_model: string
    complex_provider: string
    complex_model: string
    route_angry: bool
    route_long_bargain: bool
    gemini_key_set: bool
    claude_key_set: bool
  }
  talkerEditable: scalar (string/number/bool/null — see PHP expression)
  behavior: {
    angry_holding: scalar (string/number/bool/null — see PHP expression)
    honorific: scalar (string/number/bool/null — see PHP expression)
    daily_llm_cap: scalar (string/number/bool/null — see PHP expression)
    debounce_seconds: scalar (string/number/bool/null — see PHP expression)
  }
  working_hours: string
  negotiation: {
    max: number
    step: scalar (string/number/bool/null — see PHP expression)
    free_delivery_min: number
  }
  knowledge: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    title: scalar (string/number/bool/null — see PHP expression)
    body: scalar (string/number/bool/null — see PHP expression)
  }
  training: {
    shop_rules: array of scalar/object (row fields not read by name in JSX)
    tone: string
    language: scalar (string/number/bool/null — see PHP expression)
    delivery_inside: number
    delivery_outside: number
    delivery_time_inside: string
    delivery_time_outside: string
    cod_enabled: bool
    advance_amount: string
    bkash_number: string
    exchange_rule: string
    return_rule: string
    shop_address: string
    opening_hours: string
    suggestions: array of scalar/object (row fields not read by name in JSX)
  }
  proposals: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    title: scalar (string/number/bool/null — see PHP expression)
    detail: scalar (string/number/bool/null — see PHP expression)
    status: scalar (string/number/bool/null — see PHP expression)
    actionable: bool
  }
}
```
- `staffRoles` (server; JSX, default `null`) — PHP: `app(\App\Http\Controllers\StaffRolesController::class)->pageData($request)`

```
staffRoles: {
  can_manage: bool
  roles: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    ticks: array of scalar/object (row fields not read by name in JSX)
    staff_count: scalar (string/number/bool/null — see PHP expression)
  }
  staff: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    email: scalar (string/number/bool/null — see PHP expression)
    is_owner: bool
    role_id: scalar (string/number/bool/null — see PHP expression)
    role_name: string
    view_modules: scalar (string/number/bool/null — see PHP expression)
    monthly_salary: number
    staff_active: bool
    is_self: bool
  }
  modules: array of {
    key: scalar (string/number/bool/null — see PHP expression)
    label: scalar (string/number/bool/null — see PHP expression)
    owner_only: bool
  }
  actions: scalar (string/number/bool/null — see PHP expression)
}
```
- `totpEnabled` (server; JSX, default `false`) — PHP: `$this->totp->enabled()`
- `totpEnrolled` (server; JSX, default `false`) — PHP: `(bool) $request->user()?->hasTotpEnabled()`
- `devices` (server; JSX, default `null`) — PHP: `$this->deviceApprovalsData($request, $biz)`

```
devices: {
  require_device_approval: bool
  can_manage: bool
  pending: array of scalar/object (row fields not read by name in JSX)
  approved: array of scalar/object (row fields not read by name in JSX)
  rejected: array of scalar/object (row fields not read by name in JSX)
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `isPlatform` (server; JSX, default `false`) — PHP: `(bool) ($request->user()?->is_platform_admin)`
- `paymentGateway` (server; JSX, default `null`) — PHP: `$biz ? app(\App\Services\PaymentGatewayService::class)->view($biz, false) : null`

```
paymentGateway: {
  bkash_number_set: string
  bkash_number: scalar (string/number/bool/null — see PHP expression)
  bkash_enabled: bool
  nagad_number_set: string
  nagad_number: scalar (string/number/bool/null — see PHP expression)
  nagad_enabled: bool
  rocket_number_set: string
  rocket_number: scalar (string/number/bool/null — see PHP expression)
  rocket_enabled: bool
  ssl_store_id_set: string
  ssl_store_id: scalar (string/number/bool/null — see PHP expression)
  ssl_enabled: bool
  ssl_password_set: string
  shurjo_username_set: string
  shurjo_username: scalar (string/number/bool/null — see PHP expression)
  shurjo_enabled: bool
  shurjo_password_set: string
  instructions: string
}
```
- `platformPaymentGateway` (server; JSX, default `null`) — PHP: `($request->user()?->is_platform_admin && ! $viewing) ? app(\App\Services\PaymentGatewayService::class)->view(null) : null`

```
platformPaymentGateway: {
  bkash_number_set: string
  bkash_number: scalar (string/number/bool/null — see PHP expression)
  bkash_enabled: bool
  nagad_number_set: string
  nagad_number: scalar (string/number/bool/null — see PHP expression)
  nagad_enabled: bool
  rocket_number_set: string
  rocket_number: scalar (string/number/bool/null — see PHP expression)
  rocket_enabled: bool
  ssl_store_id_set: string
  ssl_store_id: scalar (string/number/bool/null — see PHP expression)
  ssl_enabled: bool
  ssl_password_set: string
  shurjo_username_set: string
  shurjo_username: scalar (string/number/bool/null — see PHP expression)
  shurjo_enabled: bool
  shurjo_password_set: string
  instructions: string
}
```
- `channels` (server; JSX, default `null`) — PHP: `[ 'webhook_url' => url('/api/webhooks/meta'), 'verify_token' => $isPlatform && ! $viewing ? (string) $this->settings->get('meta.verify_token', '') : '', 'app_id' => $isPlatform && ! $viewing ? (string) $this->settings->get('meta.app_id', '…`

```
channels: array of {
  value: scalar (string/number/bool/null — see PHP expression)
  app_id: scalar (string/number/bool/null — see PHP expression)
  facebook: {
    account_id: scalar (string/number/bool/null — see PHP expression)
    page_name: scalar (string/number/bool/null — see PHP expression)
    token_set: scalar (string/number/bool/null — see PHP expression)
  }
  whatsapp: {
    account_id: scalar (string/number/bool/null — see PHP expression)
    waba_id: scalar (string/number/bool/null — see PHP expression)
    phone_number: scalar (string/number/bool/null — see PHP expression)
    token_set: scalar (string/number/bool/null — see PHP expression)
  }
  instagram: {
    account_id: scalar (string/number/bool/null — see PHP expression)
    username: scalar (string/number/bool/null — see PHP expression)
    token_set: scalar (string/number/bool/null — see PHP expression)
  }
  webhook_url: scalar (string/number/bool/null — see PHP expression)
  verify_token: scalar (string/number/bool/null — see PHP expression)
  app_secret_set: scalar (string/number/bool/null — see PHP expression)
  key: scalar (string/number/bool/null — see PHP expression)
  old: scalar (string/number/bool/null — see PHP expression)
  new: scalar (string/number/bool/null — see PHP expression)
  by: scalar (string/number/bool/null — see PHP expression)
  when: scalar (string/number/bool/null — see PHP expression)
}
```
- `myChannels` (server; JSX, default `null`) — PHP: `app(\App\Services\ChannelConnectionService::class)->viewFor($biz, $viewing)`

```
myChannels: array of scalar/object (row fields not read by name in JSX)
```
- `channelsPlatform` (server; JSX, default `false`) — PHP: `$isPlatform && ! $viewing`
- `packagesData` (server; JSX, default `null`) — PHP: `($request->user()?->is_platform_admin && ! $viewing) ? [ 'packs' => \App\Models\PointPack::orderBy('sort')->orderBy('id')->get()->map(fn ($p) => [ 'id' => $p->id, 'name' => $p->name, 'price_bdt' => (float) $p->price_bdt, 'credits' => (int)…`

```
packagesData: {
  packs: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    price_bdt: number
    credits: number
    validity_type: scalar (string/number/bool/null — see PHP expression)
    rate: number
    active: bool
    features: array of scalar/object (row fields not read by name in JSX)
    feature_labels: scalar (string/number/bool/null — see PHP expression)
    sellers: number
  }
  pricing: {
    points_per_order: number
    onboarding_fee_bdt: number
    onboarding_fee_enabled: bool
    low_balance_threshold: number
    payment_instructions: string
    enforcement_enabled: bool
  }
  registration: {
    verify_enabled: bool
    verify_channel: string
  }
}
```
- `m2` (server; JSX) — PHP: `[ 'business' => [ 'name' => $this->settings->shopName($biz), 'mobile' => $this->settings->shopContact($biz, 'mobile'), 'address' => $this->settings->shopContact($biz, 'address'), 'invoice_slug' => (string) $this->settings->bizGet($biz, "bu…`

```
m2: {
  business: {
    name: string
    mobile: string
    address: string
    invoice_slug: string
    default_delivery_cost: number
    default_delivery_cost_outside: number
    owner_name: string
    email: string
    category: string
    website: string
    currency: string
    timezone: string
    language: string
    facebook_page: string
  }
  features_menu: {
    hidden: array of scalar/object (row fields not read by name in JSX)
  }
  merchant: {
    trade_licence: string
    tin: string
    bank_account_name: string
    bank_branch: string
    account_number: string
  }
  sources: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    code: scalar (string/number/bool/null — see PHP expression)
    label: scalar (string/number/bool/null — see PHP expression)
    is_visible: scalar (string/number/bool/null — see PHP expression)
    order_count: scalar (string/number/bool/null — see PHP expression)
    is_system: scalar (string/number/bool/null — see PHP expression)
  }
  templates: {
    reminder: scalar (string/number/bool/null — see PHP expression)
    advance: scalar (string/number/bool/null — see PHP expression)
    invoice_template: string
    slip_template: string
    shipping_label_template: string
    purchase_voucher_template: string
  }
  advanced: {
    invoice_show_sku: bool
    default_source: string
    auto_call_enabled: bool
  }
  integrations: {
    woo: {
      status: string
      site_url: scalar (string/number/bool/null — see PHP expression)
      last_event_at: string
    }
    couriers_active: number
    couriers_total: number
    facebook: scalar (string/number/bool/null — see PHP expression)
    whatsapp: scalar (string/number/bool/null — see PHP expression)
    instagram: bool
    sms_has_key: bool
    sms_mode: string
    gateway: bool
    api_key: bool
  }
  inventory: {
    branch_stock_enabled: bool
    warehouse_cartons: bool
    stock_management_disabled: bool
    valuation: string
  }
  finance: {
    daily_closing: bool
    advance_account_id: number
    accounts: array of {
      id: scalar (string/number/bool/null — see PHP expression)
      name: scalar (string/number/bool/null — see PHP expression)
    }
  }
  marketing_sms: {
    rate: number
    cap_day: number
    cap_week: number
    balance: number
    provider: string
    mode: string
    sender_id: string
    has_key: bool
    has_webhook_secret: bool
  }
  toggles: {
    show_email: bool
    show_alt_number: bool
    mandatory_source: bool
    mandatory_shipping_note: bool
    mandatory_advance_txn: bool
    cross_sale: bool
  }
  deletionLogs: array of {
    id: scalar (string/number/bool/null — see PHP expression)
    type: string
    ref: scalar (string/number/bool/null — see PHP expression)
    by: scalar (string/number/bool/null — see PHP expression)
    reason: scalar (string/number/bool/null — see PHP expression)
    when: string
    date: string
    restorable: bool
    restored: bool
  }
  changeHistory: array of {
    key: scalar (string/number/bool/null — see PHP expression)
    old: string
    new: string
    by: scalar (string/number/bool/null — see PHP expression)
    when: string
  }
}
```

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Settings/Index.jsx:215` — `...(m2.merchant || {})`
- `resources/js/Pages/Settings/Index.jsx:230` — `owner_name`, `email`, `category`, `website`, `currency`, `timezone`, `language`, `facebook_page`, `...m2.business`
- `resources/js/Pages/Settings/Index.jsx:260` — initial value not an object literal: `blank`
- `resources/js/Pages/Settings/Index.jsx:395` — `app_id`, `app_secret`, `facebook_account_id`, `facebook_page_name`, `facebook_token`, `whatsapp_account_id`, `whatsapp_waba_id`, `whatsapp_phone_number`, `whatsapp_token`, `instagram_account_id`, `instagram_username`, `instagram_token`
- `resources/js/Pages/Settings/Index.jsx:476` — `channel`, `external_id`, `parent_external_id`, `phone_number`, `token`
- `resources/js/Pages/Settings/Index.jsx:616` — initial value not an object literal: `blank`
- `resources/js/Pages/Settings/Index.jsx:629` — `phone`, `message`
- `resources/js/Pages/Settings/Index.jsx:689` — initial value not an object literal: `initial`
- `resources/js/Pages/Settings/Index.jsx:799` — `rule`
- `resources/js/Pages/Settings/Index.jsx:800` — `title`, `body`
- `resources/js/Pages/Settings/Index.jsx:801` — `delivery_inside`, `delivery_outside`
- `resources/js/Pages/Settings/Index.jsx:899` — `name`, `trigger_type`, `match_text`, `action`, `reply_template`, `active`
- `resources/js/Pages/Settings/Index.jsx:934` — `name`, `trigger_type`, `match_text`, `action`, `reply_template`
- `resources/js/Pages/Settings/Index.jsx:957` — `facebook`, `whatsapp`, `instagram`, `comment`, `working_hours`
- `resources/js/Pages/Settings/Index.jsx:985` — `enabled`, `normal_provider`, `normal_model`, `complex_provider`, `complex_model`, `route_angry`, `route_long_bargain`, `gemini_key`, `claude_key`
- `resources/js/Pages/Settings/Index.jsx:1055` — `angry_holding`, `honorific`, `daily_llm_cap`, `debounce_seconds`
- `resources/js/Pages/Settings/Index.jsx:1086` — `max_discount`, `step`, `free_delivery_min`
- `resources/js/Pages/Settings/Index.jsx:1119` — `title`, `body`
- `resources/js/Pages/Settings/Index.jsx:1133` — `title`, `body`
- `resources/js/Pages/Settings/Index.jsx:1408` — `name`, `price_bdt`, `credits`, `validity_type`, `features`
- `resources/js/Pages/Settings/Index.jsx:1409` — `name`, `price_bdt`, `credits`, `validity_type`, `active`, `features`
- `resources/js/Pages/Settings/Index.jsx:1496` — `points_per_order`, `onboarding_fee_bdt`, `onboarding_fee_enabled`, `low_balance_threshold`, `payment_instructions`, `enforcement_enabled`
- `resources/js/Pages/Settings/Index.jsx:1540` — `verify_enabled`, `verify_channel`
- `resources/js/Pages/Settings/PixelSettings.jsx:16` — `id`, `token`, `test_event_code`
- `resources/js/Pages/Settings/PaymentGatewayForm.jsx:14` — `bkash_number`, `bkash_enabled`, `nagad_number`, `nagad_enabled`, `rocket_number`, `rocket_enabled`, `ssl_store_id`, `ssl_enabled`, `ssl_password`, `shurjo_username`, `shurjo_enabled`, `shurjo_password`, `instructions`
- `resources/js/Pages/Settings/StaffRoles.jsx:44` — `name`, `ticks`
- `resources/js/Pages/Settings/StaffRoles.jsx:77` — `name`, `role_id`, `monthly_salary`, `staff_active`, `password`
- `resources/js/Pages/Settings/StaffRoles.jsx:159` — `name`, `email`, `password`, `role_id`, `monthly_salary`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/settings/features-menu'` | `settings.featuresMenu` | `hidden` | `Settings/Index.jsx:204` |
| `form.post` | POST | `'/settings/merchant'` | `settings.merchant` | `preserveScroll` | `Settings/Index.jsx:217` |
| `form.post` | POST | `'/settings/business'` | `settings.business` | `preserveScroll` | `Settings/Index.jsx:237` |
| `form.post` | POST | `'/settings/auto-approve'` | `settings.autoApprove` | `preserveScroll` | `Settings/Index.jsx:263` |
| `form.post` | POST | `'/settings/channels'` | `settings.channels` | `preserveScroll` | `Settings/Index.jsx:410` |
| `form.post` | POST | `'/settings/my-channels'` | `settings.myChannels.store` | `preserveScroll` | `Settings/Index.jsx:484` |
| `router.post` | POST | `'/settings/my-channels/disconnect'` | `settings.myChannels.disconnect` | `channel` | `Settings/Index.jsx:494` |
| `router.post` | POST | `'/settings/sources'` | `settings.sources` | `sources` | `Settings/Index.jsx:585` |
| `router.post` | POST | `'/settings/sources/add'` | `settings.sources.store` | `label` | `Settings/Index.jsx:586` |
| `router.delete` | DELETE | ``/settings/sources/${r.id}`` | `settings.sources.destroy` | `preserveScroll` | `Settings/Index.jsx:587` |
| `router.post` | POST | `'/settings/sources/reset'` | `settings.sources.reset` | — | `Settings/Index.jsx:607` |
| `form.post` | POST | `'/settings/marketing-sms'` | `settings.marketingSms` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:632` |
| `test.post` | POST | `'/settings/sms-test'` | `settings.smsTest` | `preserveScroll` | `Settings/Index.jsx:670` |
| `form.post` | POST | `'/settings/templates'` | `settings.templates` | `preserveScroll` | `Settings/Index.jsx:701` |
| `router.post` | POST | ``/settings/ai-proposals/${p.id}/approve`` | `settings.aiProposals.approve` | — | `Settings/Index.jsx:770` |
| `router.post` | POST | ``/settings/ai-proposals/${p.id}/reject`` | `settings.aiProposals.reject` | — | `Settings/Index.jsx:771` |
| `router.delete` | DELETE | ``/settings/ai-training/rules/${i}`` | `settings.aiTraining.rules.destroy` | `preserveScroll` | `Settings/Index.jsx:821` |
| `ruleForm.post` | POST | `'/settings/ai-training/rules'` | `settings.aiTraining.rules.store` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:825` |
| `router.post` | POST | `'/settings/ai-training/learn'` | `settings.aiTraining.learn` | — | `Settings/Index.jsx:830` |
| `router.post` | POST | ``/settings/ai-training/suggestions/${i}/approve`` | `settings.aiTraining.suggestions.approve` | — | `Settings/Index.jsx:840` |
| `router.post` | POST | ``/settings/ai-training/suggestions/${i}/reject`` | `settings.aiTraining.suggestions.reject` | — | `Settings/Index.jsx:841` |
| `router.delete` | DELETE | ``/settings/ai-knowledge/${e.id}`` | `settings.aiKnowledge.destroy` | `preserveScroll` | `Settings/Index.jsx:854` |
| `qaForm.post` | POST | `'/settings/ai-knowledge'` | `settings.aiKnowledge.store` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:859` |
| `delivery.post` | POST | `'/settings/ai-training/profile'` | `settings.aiTraining.profile` | `preserveScroll` | `Settings/Index.jsx:866` |
| `router.post` | POST | `'/settings/ai-training/teach'` | `settings.aiTraining.teach` | `question`, `answer` | `Settings/Index.jsx:890` |
| `form.patch` | PATCH | ``/settings/ai-rules/${rule.id}`` | `settings.aiRules.update` | `preserveScroll` | `Settings/Index.jsx:901` |
| `router.patch` | PATCH | ``/settings/ai-rules/${rule.id}`` | `settings.aiRules.update` | `...form.data`, `active` | `Settings/Index.jsx:906` |
| `router.delete` | DELETE | ``/settings/ai-rules/${rule.id}`` | `settings.aiRules.destroy` | `preserveScroll` | `Settings/Index.jsx:910` |
| `form.post` | POST | `'/settings/ai-rules'` | `settings.aiRules.store` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:938` |
| `form.post` | POST | `'/settings/ai-reply'` | `settings.aiReply` | `preserveScroll` | `Settings/Index.jsx:961` |
| `form.post` | POST | `'/settings/ai-talker'` | `settings.aiTalker` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:1034` |
| `form.post` | POST | `'/settings/ai-behavior'` | `settings.aiBehavior` | `preserveScroll` | `Settings/Index.jsx:1062` |
| `form.post` | POST | `'/settings/ai-negotiation'` | `settings.aiNegotiation` | `preserveScroll` | `Settings/Index.jsx:1102` |
| `add.post` | POST | `'/settings/ai-knowledge'` | `settings.aiKnowledge.store` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:1123` |
| `form.patch` | PATCH | ``/settings/ai-knowledge/${entry.id}`` | `settings.aiKnowledge.update` | `preserveScroll` | `Settings/Index.jsx:1135` |
| `router.delete` | DELETE | ``/settings/ai-knowledge/${entry.id}`` | `settings.aiKnowledge.destroy` | `preserveScroll` | `Settings/Index.jsx:1139` |
| `router.post` | POST | ``/settings/deletion-logs/${l.id}/restore`` | `settings.deletionLogs.restore` | — | `Settings/Index.jsx:1158` |
| `router.post` | POST | `'/settings/advanced'` | `settings.advanced` | `invoice_show_sku`, `default_source` | `Settings/Index.jsx:1199` |
| `router.post` | POST | `'/call-center/auto/toggle'` | `callcenter.auto.toggle` | `enabled` | `Settings/Index.jsx:1205` |
| `router.post` | POST | `'/settings/auto-approve'` | `settings.autoApprove` | `auto_approve_enabled`, `auto_approve_threshold` | `Settings/Index.jsx:1214` |
| `router.post` | POST | `'/settings/order-archive'` | `settings.orderArchive` | `auto_archive_enabled`, `auto_archive_days` | `Settings/Index.jsx:1224` |
| `router.post` | POST | `'/settings/cache-clear'` | `settings.cacheClear` | — | `Settings/Index.jsx:1229` |
| `router.post` | POST | `'/settings/maintenance/rederive-stock'` | `settings.maintenance.rederiveStock` | — | `Settings/Index.jsx:1233` |
| `router.post` | POST | `'/settings/totp'` | `settings.totp` | `enabled` | `Settings/Index.jsx:1256` |
| `router.post` | POST | `'/settings/devices/toggle'` | `settings.devices.toggle` | `enabled` | `Settings/Index.jsx:1273` |
| `router.post` | POST | ``/settings/devices/${d.id}/${action}`` | `settings.devices.approve` | — | `Settings/Index.jsx:1296` |
| `router.post` | POST | `'/settings/finance'` | `settings.finance` | `daily_closing`, `advance_account_id` | `Settings/Index.jsx:1345` |
| `router.post` | POST | `'/settings/inventory'` | `settings.inventory` | `<inv>` | `Settings/Index.jsx:1371` |
| `router.post` | POST | `'/settings/order-toggles'` | `settings.orderToggles` | `<tg>` | `Settings/Index.jsx:1394` |
| `addForm.post` | POST | `'/settings/packages'` | `settings.packages.store` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:1410` |
| `editForm.patch` | PATCH | ``/settings/packages/${editing.id}`` | `settings.packages.update` | `preserveScroll`, `onSuccess` | `Settings/Index.jsx:1412` |
| `router.delete` | DELETE | ``/settings/packages/${p.id}`` | `settings.packages.destroy` | `preserveScroll` | `Settings/Index.jsx:1413` |
| `form.post` | POST | `'/settings/pricing'` | `settings.pricing` | `preserveScroll` | `Settings/Index.jsx:1515` |
| `form.post` | POST | `'/settings/registration'` | `settings.registration` | `preserveScroll` | `Settings/Index.jsx:1551` |
| `fetch` | POST | `'/settings/channels/check'` | `settings.channels.check` | `channel` | `Settings/Index.jsx:415` |
| `fetch` | POST | `'/settings/my-channels/check'` | `settings.myChannels.check` | `channel` | `Settings/Index.jsx:489` |
| `fetch` | POST | `'/settings/sms-check'` | `settings.smsCheck` | `key` | `Settings/Index.jsx:623` |
| `fetch` | POST | `'/settings/ai-rules/test'` | `settings.aiRules.test` | `text` | `Settings/Index.jsx:738` |
| `fetch` | POST | `'/settings/ai-training/test'` | `settings.aiTraining.test` | `text` | `Settings/Index.jsx:811` |
| `fetch` | POST | `'/settings/ai-talker/test'` | `settings.aiTalker.test` | `provider`, `key` | `Settings/Index.jsx:1001` |
| `router.post` | POST | `'/settings/couriers'` | `settings.couriers.store` | `<payload>` | `Settings/CourierSettings.jsx:100` |
| `router.patch` | PATCH | ``/settings/couriers/${method.id}`` | `settings.couriers.update` | `<payload>` | `Settings/CourierSettings.jsx:101` |
| `router.post` | POST | `'/settings/courier-rules'` | `settings.courierRules.store` | `scope`, `product_id`, `category`, `district`, `area`, `courier_method_id`, `priority` | `Settings/CourierSettings.jsx:153` |
| `router.post` | POST | ``/settings/couriers/${m.id}/sync-stores`` | `settings.couriers.syncStores` | — | `Settings/CourierSettings.jsx:186` |
| `router.post` | POST | ``/settings/couriers/${m.id}/default`` | `settings.couriers.default` | — | `Settings/CourierSettings.jsx:187` |
| `router.post` | POST | ``/settings/couriers/${m.id}/preferred`` | `settings.couriers.preferred` | — | `Settings/CourierSettings.jsx:188` |
| `router.post` | POST | ``/settings/couriers/${m.id}/toggle`` | `settings.couriers.toggle` | — | `Settings/CourierSettings.jsx:189` |
| `router.delete` | DELETE | ``/settings/couriers/${m.id}`` | `settings.couriers.destroy` | — | `Settings/CourierSettings.jsx:190` |
| `router.delete` | DELETE | ``/settings/courier-rules/${r.id}`` | `settings.courierRules.destroy` | — | `Settings/CourierSettings.jsx:206` |
| `form.post` | POST | ``/settings/pixel/${provider}`` | `settings.pixel.save` | `preserveScroll` | `Settings/PixelSettings.jsx:19` |
| `router.post` | POST | ``/settings/pixel/${provider}/test`` | `settings.pixel.test` | — | `Settings/PixelSettings.jsx:36` |
| `form.post` | POST | `action` | — | `preserveScroll`, `onSuccess` | `Settings/PaymentGatewayForm.jsx:22` |
| `form.patch` | PATCH | ``/settings/staff-roles/${role.id}`` | `settings.staffRoles.update` | `<opts>` | `Settings/StaffRoles.jsx:55` |
| `form.post` | POST | `'/settings/staff-roles'` | `settings.staffRoles.store` | `<opts>` | `Settings/StaffRoles.jsx:56` |
| `form.patch` | PATCH | ``/settings/staff/${person.id}`` | `settings.staff.update` | `preserveScroll`, `onSuccess` | `Settings/StaffRoles.jsx:86` |
| `newStaff.post` | POST | `'/settings/staff'` | `settings.staff.store` | `preserveScroll`, `onSuccess` | `Settings/StaffRoles.jsx:162` |
| `router.delete` | DELETE | ``/settings/staff-roles/${role.id}`` | `settings.staffRoles.destroy` | `preserveScroll` | `Settings/StaffRoles.jsx:166` |


## Storefront

### `Storefront/Connect`

- File: `resources/js/Pages/Storefront/Connect.jsx` · default export `Connect`
- Rendered by: `StorefrontController@connect` — `app/Http/Controllers/StorefrontController.php:813` · props expression: `[ 'sf' => $this->view($request, $sf), 'endpoint' => url('/api/external/v1/orders'), 'businessPublicId' => (string) (\App\Models\Business::find($biz)?->public_i…`
- Page-local partials included in the call tables: `resources/js/Pages/Storefront/partials/ApiKeySection.jsx`, `resources/js/Pages/Storefront/partials/WebhookSection.jsx`, `resources/js/Pages/Storefront/partials/WooConnectSection.jsx`, `resources/js/Pages/Storefront/partials/WooStatusMapSection.jsx`, `resources/js/Pages/Storefront/partials/ProductMappingSection.jsx`, `resources/js/Pages/Storefront/partials/ConnectionHealthCard.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/connect` | `storefront.connect` | ['auth', 'verified', 'totp'] | shop · settings · view |

**Props**

- `sf` (server) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `endpoint` (server; JSX) — PHP: `url('/api/external/v1/orders')`
- `businessPublicId` (server; JSX) — PHP: `(string) (\App\Models\Business::find($biz)?->public_id ?? '')`
- `apiKey` (server; JSX) — PHP: `$key ? ['last4' => (string) $key->last4, 'label' => (string) $key->label, 'last_used_at' => DhakaTime::fmt($key->last_used_at, 'd M Y, h:i A'), 'webhook_url' => (string) ($key->webhook_url ?? '')] : null`

```
apiKey: {
  last4: string
  label: string
  last_used_at: string
  webhook_url: string
}
```
- `freshKey` (server; JSX) — PHP: `$request->session()->pull('fresh_api_key')`
- `apiOrders` (server; JSX) — PHP: `$apiOrders`

```
apiOrders: array of {
  invoice: scalar (string/number/bool/null — see PHP expression)
  customer: scalar (string/number/bool/null — see PHP expression)
  total: number
  status: scalar (string/number/bool/null — see PHP expression)
  at: string
}
```
- `state` (server) — PHP: `$this->svc->menuState($biz)`
- `wooState` (server; JSX) — PHP: `\App\Support\ShopContext::id($request) === (int) $biz ? app(\App\Http\Controllers\Integrations\WooConnectController::class)->show($request)->getData(true) : ['configured' => false]`

```
wooState: {
  configured: scalar (string/number/bool/null — see PHP expression)
}
```
- `healthConnections` (server; JSX) — PHP: `\App\Models\IntegrationConnection::where('business_id', $biz) ->get(['id', 'platform']) ->map(fn ($c) => ['id' => (int) $c->id, 'platform' => (string) $c->platform])->all()`

```
healthConnections: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  platform: scalar (string/number/bool/null — see PHP expression)
}
```
- `topUpUrl` (server; JSX) — PHP: `'/billing'`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/storefront/connect/key'` | `storefront.connect.key` | — | `Storefront/Connect.jsx:25` |
| `router.reload` | RELOAD | `{ only: ['apiOrders'], preserveScroll: true }` | — | — | `Storefront/Connect.jsx:48` |
| `router.post` | POST | `'/storefront/connect/test-order'` | `storefront.connect.test` | — | `Storefront/Connect.jsx:105` |
| `fetch` | GET | `BASE + path` | — | — | `Storefront/partials/ApiKeySection.jsx:19` |
| `fetch` | GET | `BASE + path` | — | — | `Storefront/partials/WebhookSection.jsx:18` |
| `fetch` | GET | `BASE + path` | — | — | `Storefront/partials/WooConnectSection.jsx:27` |
| `fetch` | GET | `BASE + path` | — | — | `Storefront/partials/WooStatusMapSection.jsx:20` |
| `fetch` | GET | `BASE + path` | — | — | `Storefront/partials/ProductMappingSection.jsx:23` |
| `fetch` | GET | ``/storefront/integrations/connections/${connectionId}/health`` | `integrations.connections.health` | — | `Storefront/partials/ConnectionHealthCard.jsx:25` |

### `Storefront/Editor`

- File: `resources/js/Pages/Storefront/Editor.jsx` · default export `Editor`
- Rendered by: `StorefrontController@editPage` — `app/Http/Controllers/StorefrontController.php:569` · props expression: `[ 'sf' => $this->view($request, $sf), 'page' => $this->pageView($sf, $p) + [ 'draft' => $draft, 'published' => $p->published_blocks, 'versions' => $p->versions…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/pages/{page}/edit` | `storefront.pages.edit` | ['auth', 'verified', 'totp']; whereNumber('page') | shop · storefront · view |

**Props**

- `sf` (server; JSX) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `page` (server; JSX) — PHP: `$this->pageView($sf, $p) + [ 'draft' => $draft, 'published' => $p->published_blocks, 'versions' => $p->versions()->latest('id')->take(5)->get() ->map(fn ($v) => ['id' => $v->id, 'at' => DhakaTime::fmt($v->created_at, 'd M Y, h:i A')])->all…`

```
page: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  at: string
  draft: {
    blocks: scalar (string/number/bool/null — see PHP expression)
  }
  published: {
    blocks: scalar (string/number/bool/null — see PHP expression)
  }
  status: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  url: scalar (string/number/bool/null — see PHP expression)
  versions: scalar (string/number/bool/null — see PHP expression)
}
```
- `branding` (server; JSX) — PHP: `[ 'display_name' => (string) ($b['display_name'] ?? '') ?: (string) (\App\Models\Business::where('id', $sf->business_id)->value('name') ?? ''), 'theme_color' => (string) ($b['theme_color'] ?? '#411550'), 'pixel_id' => (string) ($b['pixel_i…`

```
branding: {
  display_name: string
  theme_color: string
  pixel_id: string
  ga4_id: string
  footer_text: string
  delivery_inside: scalar (string/number/bool/null — see PHP expression)
  delivery_outside: scalar (string/number/bool/null — see PHP expression)
}
```
- `presetColors` (server; JSX) — PHP: `StorefrontService::PRESET_COLORS`
- `previewUrl` (server; JSX) — PHP: `'/storefront/pages/'.$p->id.'/preview'`
- `products` (server; JSX) — PHP: `Product::where('business_id', $sf->business_id)->where('is_active', true) ->orderBy('name')->get()->map(fn ($pr) => ['id' => $pr->id, 'name' => $pr->name, 'price' => (float) $pr->effectivePrice(), 'stock' => (int) $pr->stock_qty])->all()`

```
products: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  price: number
  stock: number
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | ``/storefront/pages/${page.id}/publish`` | `storefront.pages.publish` | — | `Storefront/Editor.jsx:387` |
| `router.post` | POST | ``/storefront/pages/${page.id}/restore/${v.id}`` | `storefront.pages.restore` | — | `Storefront/Editor.jsx:393` |
| `router.post` | POST | ``/storefront/pages/${page.id}/pause`` | `storefront.pages.pause` | — | `Storefront/Editor.jsx:398` |
| `fetch` | POST | ``/storefront/pages/${page.id}/draft`` | `storefront.pages.draft` | `blocks` | `Storefront/Editor.jsx:179` |
| `fetch` | POST | `'/storefront/branding'` | `storefront.branding.save` | `<FormData: image>` | `Storefront/Editor.jsx:370` |
| `fetch` | POST | `'/storefront/images'` | `storefront.images` | `<FormData: image>` | `Storefront/Editor.jsx:464` |

### `Storefront/Overview`

- File: `resources/js/Pages/Storefront/Overview.jsx` · default export `Overview`
- Rendered by: `StorefrontController@overview` — `app/Http/Controllers/StorefrontController.php:90` · props expression: `[ 'sf' => $this->view($request, $sf), 'orderCount' => Order::where('storefront_id', $sf->id)->count(), 'openReports' => StorefrontReport::where('storefront_id'…`
- Page-local partials included in the call tables: `resources/js/Pages/Storefront/DomainLocked.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront` | `storefront.overview` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Props**

- `sf` (server; JSX) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `orderCount` (server; JSX) — PHP: `Order::where('storefront_id', $sf->id)->count()`
- `openReports` (server; JSX) — PHP: `StorefrontReport::where('storefront_id', $sf->id)->where('status', 'open')->count()`
- `hasAddress` (server; JSX) — PHP: `! empty($sf->subdomain) || $sf->domain_status === 'active'`
- `state` (server; JSX) — PHP: `$state`

```
state: {
  hasStore: scalar (string/number/bool/null — see PHP expression)
}
```
- `pageCount` (server; JSX) — PHP: `$sf->pages()->count()`
- `livePageCount` (server; JSX) — PHP: `$sf->pages()->where('status', 'live')->count()`
- `viewsTotal` (server; JSX) — PHP: `$viewsTotal`

```
viewsTotal: {
  *: scalar (string/number/bool/null — see PHP expression)
}
```
- `shopUrl` (server) — PHP: `$root?->publicUrl($sf) ?? $sf->subdomainUrl()`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/storefront/unpublish'` | `storefront.unpublish` | — | `Storefront/Overview.jsx:31` |
| `router.post` | POST | `'/storefront/publish'` | `storefront.publish` | — | `Storefront/Overview.jsx:33` |

### `Storefront/Pages`

- File: `resources/js/Pages/Storefront/Pages.jsx` · default export `Pages`
- Rendered by: `StorefrontController@pages` — `app/Http/Controllers/StorefrontController.php:472` · props expression: `[ 'sf' => $this->view($request, $sf), 'pages' => $sf->pages()->orderBy('sort')->orderBy('id')->get() ->map(fn ($p) => $this->pageView($sf, $p))->all(), 'state'…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/pages` | `storefront.pages` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Props**

- `sf` (server) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `pages` (server; JSX) — PHP: `$sf->pages()->orderBy('sort')->orderBy('id')->get() ->map(fn ($p) => $this->pageView($sf, $p))->all()`

```
pages: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  slug: scalar (string/number/bool/null — see PHP expression)
  template: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  url: string
  views: scalar (string/number/bool/null — see PHP expression)
  orders: scalar (string/number/bool/null — see PHP expression)
  isRoot: scalar (string/number/bool/null — see PHP expression)
  hasUnpublishedChanges: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  updated: string
}
```
- `state` (server) — PHP: `$this->svc->menuState($sf->business_id)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.delete` | DELETE | ``/storefront/pages/${page.id}`` | `storefront.pages.delete` | `preserveScroll`, `onSuccess` | `Storefront/Pages.jsx:31` |
| `router.reload` | RELOAD | `{ only: ['pages'], preserveScroll: true }` | — | — | `Storefront/Pages.jsx:33` |
| `router.post` | POST | ``/storefront/pages/${page.id}/pause`` | `storefront.pages.pause` | — | `Storefront/Pages.jsx:39` |
| `router.post` | POST | `'/storefront/pages'` | `storefront.pages.create` | `name`, `template` | `Storefront/Pages.jsx:65` |
| `router.post` | POST | ``/storefront/pages/${p.id}/duplicate`` | `storefront.pages.duplicate` | — | `Storefront/Pages.jsx:102` |
| `router.post` | POST | ``/storefront/pages/${p.id}/resume`` | `storefront.pages.resume` | — | `Storefront/Pages.jsx:104` |

### `Storefront/Published`

- File: `resources/js/Pages/Storefront/Published.jsx` · default export `Published`
- Rendered by: `StorefrontController@wizardDone` — `app/Http/Controllers/StorefrontController.php:409` · props expression: `[ 'sf' => $this->view($request, $sf), 'url' => $page?->publicUrl($sf) ?? $sf->subdomainUrl(), ]`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/published` | `storefront.published` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `abort_unless($sf->subdomain, 404);`

**Props**

- `sf` (server) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `url` (server; JSX) — PHP: `$page?->publicUrl($sf) ?? $sf->subdomainUrl()`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

None in the page or its page-local partials (navigation links only).

### `Storefront/Settings`

- File: `resources/js/Pages/Storefront/Settings.jsx` · default export `Settings`
- Rendered by: `StorefrontController@settingsPage` — `app/Http/Controllers/StorefrontController.php:668` · props expression: `[ 'sf' => $this->view($request, $sf), 'identity' => [ 'display_name' => (string) ($b['display_name'] ?? ''), 'logo' => $b['logo'] ?? null, 'logoUrl' => ! empty…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/settings` | `storefront.settings` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Props**

- `sf` (server; JSX) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
}
```
- `identity` (server; JSX as `identityIn`) — PHP: `[ 'display_name' => (string) ($b['display_name'] ?? ''), 'logo' => $b['logo'] ?? null, 'logoUrl' => ! empty($b['logo']) ? '/storage/'.$b['logo'] : null, 'theme_color' => (string) ($b['theme_color'] ?? '#411550'), ]`

```
identity: {
  display_name: string
  logo: scalar (string/number/bool/null — see PHP expression)
  logoUrl: string
  theme_color: string
}
```
- `contact` (server; JSX as `contactIn`) — PHP: `[ 'phone' => (string) ($b['contact_phone'] ?? ''), 'whatsapp' => (string) ($b['whatsapp'] ?? ''), 'facebook' => (string) ($b['facebook'] ?? ''), 'address' => (string) ($b['address'] ?? ''), 'return_policy' => (string) ($b['return_policy'] …`

```
contact: {
  phone: string
  whatsapp: string
  facebook: string
  address: string
  return_policy: string
  footer_text: string
}
```
- `tracking` (server; JSX as `trackingIn`) — PHP: `[ 'pixel_id' => (string) ($b['pixel_id'] ?? ''), 'ga4_id' => (string) ($b['ga4_id'] ?? ''), 'capi_token_set' => ! empty($b['capi_token_enc']), ]`

```
tracking: {
  pixel_id: string
  ga4_id: string
  capi_token_set: bool
}
```
- `charges` (server; JSX) — PHP: `[ 'delivery_inside' => $sf->deliveryInside(), 'delivery_outside' => $sf->deliveryOutside(), ]`

```
charges: {
  delivery_inside: scalar (string/number/bool/null — see PHP expression)
  delivery_outside: scalar (string/number/bool/null — see PHP expression)
}
```
- `presetColors` (server; JSX) — PHP: `StorefrontService::PRESET_COLORS`
- `imageUsageMb` (server) — PHP: `round($this->svc->imageUsageBytes($sf->business_id) / 1048576, 2)`
- `imageQuotaMb` (server) — PHP: `round($this->svc->imageQuotaBytes() / 1048576, 1)`
- `state` (server; JSX) — PHP: `$this->svc->menuState($sf->business_id)`

```
state: {
  mode: scalar (string/number/bool/null — see PHP expression)
}
```
- `domains` (server; JSX) — PHP: `$sf->domains()->orderByDesc('is_primary')->orderBy('id')->get() ->map(fn ($d) => ['id' => $d->id, 'domain' => $d->domain, 'status' => $d->status, 'isPrimary' => (bool) $d->is_primary, 'txtValue' => $d->txt_token])->all()`

```
domains: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  domain: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  isPrimary: bool
  txtValue: scalar (string/number/bool/null — see PHP expression)
}
```
- `reports` (server; JSX) — PHP: `StorefrontReport::where('storefront_id', $sf->id)->latest('id')->take(10)->get() ->map(fn ($r) => ['id' => $r->id, 'reason' => $r->reason, 'status' => $r->status, 'created' => DhakaTime::fmt($r->created_at, 'd M Y')])->all()`

```
reports: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  reason: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  created: string
}
```
- `pageConnected` (server; JSX) — PHP: `$this->svc->facebookPageId($sf->business_id) !== null`

**Forms (`useForm` field names, exact)**

- `resources/js/Pages/Storefront/Settings.jsx:23` — `section`, `display_name`, `theme_color`
- `resources/js/Pages/Storefront/Settings.jsx:24` — `section`, `phone`, `whatsapp`, `facebook`, `address`, `return_policy`, `footer_text`
- `resources/js/Pages/Storefront/Settings.jsx:25` — `section`, `delivery_inside`, `delivery_outside`
- `resources/js/Pages/Storefront/Settings.jsx:26` — `section`, `pixel_id`, `capi_token`, `ga4_id`
- `resources/js/Pages/Storefront/Settings.jsx:27` — `domain`

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `form.post` | POST | `'/storefront/settings'` | `storefront.settings.save` | `preserveScroll` | `Storefront/Settings.jsx:30` |
| `domainForm.post` | POST | `'/storefront/domains'` | `storefront.domains.request` | `preserveScroll` | `Storefront/Settings.jsx:127` |
| `router.post` | POST | ``/storefront/domains/${d.id}/primary`` | `storefront.domains.primary` | — | `Storefront/Settings.jsx:138` |
| `router.post` | POST | ``/storefront/domains/${d.id}/verify`` | `storefront.domains.verify` | — | `Storefront/Settings.jsx:139` |
| `router.delete` | DELETE | ``/storefront/domains/${d.id}`` | `storefront.domains.remove` | `preserveScroll` | `Storefront/Settings.jsx:140` |
| `fetch` | POST | `'/storefront/logo'` | `storefront.logo` | `<FormData: logo>` | `Storefront/Settings.jsx:37` |

### `Storefront/Setup`

- File: `resources/js/Pages/Storefront/Setup.jsx` · default export `Setup`
- Rendered by: `StorefrontController@setup` — `app/Http/Controllers/StorefrontController.php:789` · props expression: `[ 'shopName' => (string) (\App\Models\Business::find($biz)?->name ?? ''), // Call Center connect card (owner order 2026-12-08): the // option appears right her…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/setup` | `storefront.setup` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Extra checks inside the controller method** (on top of the registry + global gates):

- `'included' => $biz && app(\App\Services\PlanFeatureService::class)->businessHas($biz, 'call_center'),`

**Props**

- `shopName` (server; JSX) — PHP: `(string) (\App\Models\Business::find($biz)?->name ?? '')`
- `callCenter` (server; JSX) — PHP: `[ 'included' => $biz && app(\App\Services\PlanFeatureService::class)->businessHas($biz, 'call_center'), 'connected' => $biz && \App\Http\Controllers\CallCenterController::pbxConfigured(app(\App\Services\SettingsService::class), $biz), 'num…`

```
callCenter: {
  included: scalar (string/number/bool/null — see PHP expression)
  connected: scalar (string/number/bool/null — see PHP expression)
  number: string
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.visit` | GET(visit) | `'/storefront/wizard'` | `storefront.wizard` | — | `Storefront/Setup.jsx:71` |
| `router.post` | POST | `'/call-center/connect'` | `callcenter.connect` | — | `Storefront/Setup.jsx:98` |
| `router.visit` | GET(visit) | `'/billing'` | `billing` | — | `Storefront/Setup.jsx:107` |
| `router.visit` | GET(visit) | `'/storefront/connect'` | `storefront.connect` | — | `Storefront/Setup.jsx:140` |
| `fetch` | POST | `'/storefront/integrations/woo/auth-start'` | `integrations.woo.auth-start` | `site_url` | `Storefront/Setup.jsx:28` |

### `Storefront/Wizard`

- File: `resources/js/Pages/Storefront/Wizard.jsx` · default export `Wizard`
- Rendered by: `StorefrontController@wizard` — `app/Http/Controllers/StorefrontController.php:351` · props expression: `[ 'sf' => $this->view($request, $sf), 'shopName' => $shopName, 'onboarding' => ['step' => (int) $ob->step, 'payload' => (array) $ob->payload], 'presetColors' =…`
- Page-local partials included in the call tables: `resources/js/Pages/Storefront/DomainLocked.jsx`
- Shared props read directly in this file: `flash`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/storefront/wizard` | `storefront.wizard` | ['auth', 'verified', 'totp'] | shop · storefront · view |

**Props**

- `sf` (server; JSX) — PHP: `$this->view($request, $sf)`

```
sf: {
  id: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  subdomain: scalar (string/number/bool/null — see PHP expression)
  subdomainUrl: scalar (string/number/bool/null — see PHP expression)
  customDomain: scalar (string/number/bool/null — see PHP expression)
  domainStatus: scalar (string/number/bool/null — see PHP expression)
  domainTxtToken: scalar (string/number/bool/null — see PHP expression)
  customDomainUrl: scalar (string/number/bool/null — see PHP expression)
  publishedAt: string
  unpublishedReason: scalar (string/number/bool/null — see PHP expression)
  platformDomain: string
  serverIp: string
  cnameTarget: string
  domainLocked: bool
  hasPaid: bool
  logoUrl: scalar (string/number/bool/null — see PHP expression)
}
```
- `shopName` (server; JSX, default `''`) — PHP: `$shopName`
- `onboarding` (server; JSX) — PHP: `['step' => (int) $ob->step, 'payload' => (array) $ob->payload]`

```
onboarding: {
  step: number
  payload: scalar (string/number/bool/null — see PHP expression)
}
```
- `presetColors` (server; JSX) — PHP: `StorefrontService::PRESET_COLORS`
- `state` (server) — PHP: `$this->svc->menuState($sf->business_id)`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/storefront/wizard/publish'` | `storefront.wizard.publish` | `template`, `name`, `color`, `slug`, `agree` | `Storefront/Wizard.jsx:76` |
| `router.visit` | GET(visit) | `'/storefront/connect'` | `storefront.connect` | — | `Storefront/Wizard.jsx:102` |
| `fetch` | POST | `'/storefront/logo'` | `storefront.logo` | `<FormData: logo>` | `Storefront/Wizard.jsx:43` |
| `fetch` | POST | `'/storefront/onboarding'` | `storefront.onboarding.save` | `step`, `payload` | `Storefront/Wizard.jsx:53` |
| `fetch` | GET | ``/storefront/availability?slug=${encodeURIComponent(v)}`` | `storefront.availability` | `<FormData: logo>` | `Storefront/Wizard.jsx:68` |


## WorkInbox

### `WorkInbox/Control`

- File: `resources/js/Pages/WorkInbox/Control.jsx` · default export `Control`
- Rendered by: `WorkInboxController@control` — `app/Http/Controllers/WorkInboxController.php:231` · props expression: `[ 'kpis' => $kpis, 'poolTasks' => $this->presentMany($pool), 'tasks' => $this->presentMany($tasks), 'staff' => $this->staff($biz), 'filters' => $filters, 'rule…`
- Page-local partials included in the call tables: `resources/js/Pages/WorkInbox/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/work-inbox/control` | `workinbox.control` | ['auth', 'verified', 'totp'] | shop · workinbox · view |

**Props**

- `kpis` (server; JSX) — PHP: `$kpis`

```
kpis: {
  open_total: number
  unassigned: number
  overdue: number
  done_today: number
}
```
- `poolTasks` (server; JSX) — PHP: `$this->presentMany($pool)`

```
poolTasks: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  title: scalar (string/number/bool/null — see PHP expression)
  detail: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  priority: scalar (string/number/bool/null — see PHP expression)
  priority_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  link: scalar (string/number/bool/null — see PHP expression)
  link_label: string
  rule_num: scalar (string/number/bool/null — see PHP expression)
  rule_name: scalar (string/number/bool/null — see PHP expression)
  note_required: bool
  assignee_id: scalar (string/number/bool/null — see PHP expression)
  assignee_label: string
  created_label: string
  due: {
    text: scalar (string/number/bool/null — see PHP expression)
    chip: string
  }
  is_overdue: scalar (string/number/bool/null — see PHP expression)
  escalated: bool
  done_note: scalar (string/number/bool/null — see PHP expression)
  done_by_label: scalar (string/number/bool/null — see PHP expression)
  done_label: string
  auto_close_reason: scalar (string/number/bool/null — see PHP expression)
  closed_label: string
}
```
- `tasks` (server; JSX) — PHP: `$this->presentMany($tasks)`

```
tasks: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  title: scalar (string/number/bool/null — see PHP expression)
  detail: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  priority: scalar (string/number/bool/null — see PHP expression)
  priority_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  link: scalar (string/number/bool/null — see PHP expression)
  link_label: string
  rule_num: scalar (string/number/bool/null — see PHP expression)
  rule_name: scalar (string/number/bool/null — see PHP expression)
  note_required: bool
  assignee_id: scalar (string/number/bool/null — see PHP expression)
  assignee_label: string
  created_label: string
  due: {
    text: scalar (string/number/bool/null — see PHP expression)
    chip: string
  }
  is_overdue: scalar (string/number/bool/null — see PHP expression)
  escalated: bool
  done_note: scalar (string/number/bool/null — see PHP expression)
  done_by_label: scalar (string/number/bool/null — see PHP expression)
  done_label: string
  auto_close_reason: scalar (string/number/bool/null — see PHP expression)
  closed_label: string
}
```
- `staff` (server; JSX) — PHP: `$this->staff($biz)`

```
staff: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  role: scalar (string/number/bool/null — see PHP expression)
}
```
- `filters` (server; JSX) — PHP: `$filters`

```
filters: {
  status: string
  source: string
  assignee: string
  due: string
  q: string
  rule: string
}
```
- `ruleLabel` (server; JSX) — PHP: `$ruleLabel`

```
ruleLabel: array of scalar/object (row fields not read by name in JSX)
```
- `sources` (server; JSX) — PHP: `WorkInboxService::GROUPS + ['manual' => 'Manual']`

```
sources: {
  *: scalar (string/number/bool/null — see PHP expression)
}
```

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.get` | GET | `'/work-inbox/control'` | `workinbox.control` | — | `WorkInbox/Control.jsx:16` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/reassign`` | `workinbox.tasks.reassign` | `user_id` | `WorkInbox/Control.jsx:104` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/start`` | `workinbox.tasks.start` | — | `WorkInbox/Control.jsx:112` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/start`` | `workinbox.tasks.start` | — | `WorkInbox/parts.jsx:45` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/done`` | `workinbox.tasks.done` | `note` | `WorkInbox/parts.jsx:63` |
| `router.post` | POST | `'/work-inbox/tasks'` | `workinbox.tasks.store` | `<data>` | `WorkInbox/parts.jsx:97` |

### `WorkInbox/MyWork`

- File: `resources/js/Pages/WorkInbox/MyWork.jsx` · default export `MyWork`
- Rendered by: `WorkInboxController@my` — `app/Http/Controllers/WorkInboxController.php:267` · props expression: `[ 'kpis' => $kpis, 'tasks' => $this->presentMany($mine), 'staff' => $this->staff($biz), 'sources' => WorkInboxService::GROUPS + ['manual' => 'Manual'], ]`
- Page-local partials included in the call tables: `resources/js/Pages/WorkInbox/parts.jsx`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/work-inbox/my` | `workinbox.my` | ['auth', 'verified', 'totp'] | shop · workinbox · view |

**Props**

- `kpis` (server; JSX) — PHP: `$kpis`

```
kpis: {
  open: number
  overdue: number
  due_today: number
  critical: number
  done_today: number
}
```
- `tasks` (server; JSX) — PHP: `$this->presentMany($mine)`

```
tasks: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  title: scalar (string/number/bool/null — see PHP expression)
  detail: scalar (string/number/bool/null — see PHP expression)
  status: scalar (string/number/bool/null — see PHP expression)
  priority: scalar (string/number/bool/null — see PHP expression)
  priority_label: scalar (string/number/bool/null — see PHP expression)
  source: scalar (string/number/bool/null — see PHP expression)
  source_label: scalar (string/number/bool/null — see PHP expression)
  link: scalar (string/number/bool/null — see PHP expression)
  link_label: string
  rule_num: scalar (string/number/bool/null — see PHP expression)
  rule_name: scalar (string/number/bool/null — see PHP expression)
  note_required: bool
  assignee_id: scalar (string/number/bool/null — see PHP expression)
  assignee_label: string
  created_label: string
  due: {
    text: scalar (string/number/bool/null — see PHP expression)
    chip: string
  }
  is_overdue: scalar (string/number/bool/null — see PHP expression)
  escalated: bool
  done_note: scalar (string/number/bool/null — see PHP expression)
  done_by_label: scalar (string/number/bool/null — see PHP expression)
  done_label: string
  auto_close_reason: scalar (string/number/bool/null — see PHP expression)
  closed_label: string
}
```
- `staff` (server; JSX) — PHP: `$this->staff($biz)`

```
staff: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  role: scalar (string/number/bool/null — see PHP expression)
}
```
- `sources` (server; JSX) — PHP: `WorkInboxService::GROUPS + ['manual' => 'Manual']`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/work-inbox/tasks/bulk-done'` | `workinbox.tasks.bulkDone` | `ids` | `WorkInbox/MyWork.jsx:32` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/start`` | `workinbox.tasks.start` | — | `WorkInbox/parts.jsx:45` |
| `router.post` | POST | ``/work-inbox/tasks/${task.id}/done`` | `workinbox.tasks.done` | `note` | `WorkInbox/parts.jsx:63` |
| `router.post` | POST | `'/work-inbox/tasks'` | `workinbox.tasks.store` | `<data>` | `WorkInbox/parts.jsx:97` |

### `WorkInbox/Settings`

- File: `resources/js/Pages/WorkInbox/Settings.jsx` · default export `Settings`
- Rendered by: `WorkInboxController@settings` — `app/Http/Controllers/WorkInboxController.php:297` · props expression: `[ 'groups' => $groups, 'toggles' => [ 'notify_new' => $this->wi->toggle($biz, 'notify_new'), 'notify_overdue' => $this->wi->toggle($biz, 'notify_overdue'), 'au…`

**Route(s)**

| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |
|---|---|---|---|---|
| GET | `/work-inbox/settings` | `workinbox.settings` | ['auth', 'verified', 'totp'] | shop · workinbox · view |

**Props**

- `groups` (server; JSX) — PHP: `$groups`

```
groups: array of {
  rules: array of {
    key: scalar (string/number/bool/null — see PHP expression)
    enabled: scalar (string/number/bool/null — see PHP expression)
    value: scalar (string/number/bool/null — see PHP expression)
    unit: scalar (string/number/bool/null — see PHP expression)
    priority: scalar (string/number/bool/null — see PHP expression)
    push: scalar (string/number/bool/null — see PHP expression)
    assign: scalar (string/number/bool/null — see PHP expression)
    assign_user: scalar (string/number/bool/null — see PHP expression)
    num: scalar (string/number/bool/null — see PHP expression)
    name: scalar (string/number/bool/null — see PHP expression)
    desc: scalar (string/number/bool/null — see PHP expression)
    immediate: scalar (string/number/bool/null — see PHP expression)
  }
  key: scalar (string/number/bool/null — see PHP expression)
  label: scalar (string/number/bool/null — see PHP expression)
  count: scalar (string/number/bool/null — see PHP expression)
}
```
- `toggles` (server; JSX) — PHP: `[ 'notify_new' => $this->wi->toggle($biz, 'notify_new'), 'notify_overdue' => $this->wi->toggle($biz, 'notify_overdue'), 'auto_close' => $this->wi->toggle($biz, 'auto_close'), 'my_work_enabled' => $this->wi->myWorkEnabled($biz), ]`

```
toggles: {
  notify_new: bool
  notify_overdue: bool
  auto_close: bool
  my_work_enabled: bool
}
```
- `staff` (server; JSX) — PHP: `$this->staff($biz)`

```
staff: array of {
  id: scalar (string/number/bool/null — see PHP expression)
  name: scalar (string/number/bool/null — see PHP expression)
  role: scalar (string/number/bool/null — see PHP expression)
}
```
- `priorities` (server; JSX) — PHP: `WorkInboxService::PRIORITIES`
- `assignees` (server; JSX) — PHP: `WorkInboxService::ASSIGNEES`

**Forms (`useForm` field names, exact)**

None in the page or its page-local partials.

**Submit / data calls (exact targets as written)**

| Call | Method | Target | Route name | Payload fields | Where |
|---|---|---|---|---|---|
| `router.post` | POST | `'/work-inbox/settings'` | `workinbox.settings.save` | `rules`, `toggles` | `WorkInbox/Settings.jsx:19` |


## Appendix — files under `Pages/` that no controller renders directly

Partials, shared page pieces and screens reached from another page. They are part of the frontend copy and must not be dropped; their `useForm`/submit calls are included in the section of every page that imports them.

- `resources/js/Pages/Ads/ConnectHelp.jsx` — imported by: `Ads/Meta`, `Settings/Index`
- `resources/js/Pages/Ads/Index.jsx` — not imported by any rendered page (check before touching)
- `resources/js/Pages/Ads/shared.jsx` — imported by: `Ads/Dashboard`, `Ads/Meta`, `Ads/Platform`, `Ads/Profit`, `Ads/RecordSpend`
- `resources/js/Pages/Finance/EntrySheet.jsx` — imported by: `Finance/Accounts`, `Finance/CashFlow`, `Finance/Dashboard`, `Finance/IncomeExpense`
- `resources/js/Pages/Hrm/parts.jsx` — imported by: `Hrm/Attendance`, `Hrm/Dashboard`, `Hrm/Payroll`
- `resources/js/Pages/Inventory/ProductFields.jsx` — imported by: `Inventory/AddProduct`, `Inventory/Branches`, `Inventory/Dashboard`, `Inventory/Ledger`, `Inventory/Products`, `Inventory/Warranty`
- `resources/js/Pages/Marketing/parts.jsx` — imported by: `Marketing/Automation`, `Marketing/Growth`, `Marketing/Report`, `Marketing/Sms`
- `resources/js/Pages/Orders/ui.jsx` — imported by: `Delivery/InvoiceUpload`, `Delivery/Ledger`, `Delivery/Parcels`, `Delivery/ReadyToShip`, `Orders/AutoCall`, `Orders/Create`, `Orders/Dashboard`, `Orders/Index`, `Orders/Invoice`, `Orders/PackingSlip`, `Orders/PosIndex`, `Orders/Preorders`, `Orders/Show`, `Orders/SuperEdit`
- `resources/js/Pages/Platform/CallCenter/AdminShell.jsx` — imported by: `Platform/CallCenter/Approvals`, `Platform/CallCenter/Audit`, `Platform/CallCenter/Leads`, `Platform/CallCenter/Numbers`, `Platform/CallCenter/Overview`, `Platform/CallCenter/Pricing`, `Platform/CallCenter/Sellers`, `Platform/CallCenter/Usage`
- `resources/js/Pages/Profile/Partials/DeleteUserForm.jsx` — imported by: `Profile/Edit`
- `resources/js/Pages/Profile/Partials/UpdatePasswordForm.jsx` — imported by: `Profile/Edit`
- `resources/js/Pages/Profile/Partials/UpdateProfileInformationForm.jsx` — imported by: `Profile/Edit`
- `resources/js/Pages/Purchase/shared.jsx` — imported by: `Purchase/Create`, `Purchase/Dashboard`, `Purchase/Index`, `Purchase/QuickStock`, `Purchase/Receive`, `Purchase/Show`, `Purchase/Suppliers`
- `resources/js/Pages/Reports/parts.jsx` — imported by: `Reports/Call`, `Reports/Courier`, `Reports/Customer`, `Reports/Employee`, `Reports/Order`, `Reports/Pl`, `Reports/Product`
- `resources/js/Pages/Settings/CourierSettings.jsx` — imported by: `Settings/Index`
- `resources/js/Pages/Settings/PaymentGatewayForm.jsx` — imported by: `Settings/Index`
- `resources/js/Pages/Settings/PixelSettings.jsx` — imported by: `Settings/Index`
- `resources/js/Pages/Settings/StaffRoles.jsx` — imported by: `Settings/Index`
- `resources/js/Pages/Storefront/Branding.jsx` — not imported by any rendered page (check before touching)
- `resources/js/Pages/Storefront/Builder.jsx` — not imported by any rendered page (check before touching)
- `resources/js/Pages/Storefront/DomainLocked.jsx` — imported by: `Storefront/Overview`, `Storefront/Wizard`
- `resources/js/Pages/Storefront/Domains.jsx` — not imported by any rendered page (check before touching)
- `resources/js/Pages/Storefront/Subdomain.jsx` — not imported by any rendered page (check before touching)
- `resources/js/Pages/Storefront/partials/ApiKeySection.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/Storefront/partials/ConnectionHealthCard.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/Storefront/partials/ProductMappingSection.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/Storefront/partials/WebhookSection.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/Storefront/partials/WooConnectSection.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/Storefront/partials/WooStatusMapSection.jsx` — imported by: `Storefront/Connect`
- `resources/js/Pages/WorkInbox/parts.jsx` — imported by: `WorkInbox/Control`, `WorkInbox/MyWork`

## Verification note (hand spot-checks, 2026-12-17)

Checked by reading the controller, the JSX and the generated section side
by side, and fixed in the extractor where they disagreed:

- `Auth/Login` — props `canResetPassword`, `status`; `GET /admin/login`
  (`login`, guest, public); useForm `email/password/remember`;
  `post(route('login'))`. Correct after adding bare destructured
  `post(...)` calls to the extractor.
- `Orders/Index` — all 10 controller props; `rows[]` now carries the full
  `OrderController@row()` shape (items, fraud, call_state, woo_status,
  courier_name, suggested_method_id…); `counts` is a status-keyed map with
  `All`/`Archived`, not an array; `orders` is `$page->items()` (a plain
  list the JSX does not destructure), `pagination` is the custom
  `{current, last, total}`. Comments before a PHP array key were dropping
  fields — fixed.
- `Dashboard` (seller, out of scope) — billing/my/history/ov/dc/ops/prod/
  mkt/team/act, resolved through `DashboardStatsService`.
- `Platform/Dashboard` — `PlatformHomeService::dashboardData()` followed
  into `sellerRow()`, so sellers/topSellers/expiring carry the full shop
  row; stats, recentPayments, packages present. Both `/dashboard` and
  `/admin` listed.
- `Settings/Index` — 22 props, page-local partials (CourierSettings,
  PixelSettings, ConnectHelp, PaymentGatewayForm, StaffRoles) and their
  submit calls included.
- `Platform/CallCenter/Overview` — `$this->common() + $this->admin->
  overview()` both resolved (CallAdminService), platform registry context.
- `Finance/Dashboard` — `$props` variable resolved from both render sites
  in `FinanceController@dashboard`; `props` object parameter in JSX read.
- `Module/Placeholder` — route closure, slug whitelist
  (task/call-center/ads/support), `title` only.
- `CallCenter/Inactive` — no route of its own: `CallCenterSetupGate`
  renders it with HTTP 403 for staff while setup is incomplete; the gated
  GET routes are listed.
- `Ads/Platform` — reached only through the `/ads/tiktok` and `/ads/google`
  route closures; both listed.
- `Reports/*` — `['preset' => ...] + $this->xData(...)` merges resolved;
  P&L and Call dummy rows hand-checked against `ReportsController`
  (label/amount rows, `total: true` on Net profit). `Reports/Limits`
  genuinely has no props (parked page).

Not verified by rendering: no page was run in a browser against the dummy
data in this pass. If a page crashes in preview, add the missing dummy
field to `preview-data/` — never change page code to fit the mock.

