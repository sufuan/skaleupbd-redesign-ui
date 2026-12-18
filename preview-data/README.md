# Preview data — rich dummy data, exact shapes

Fake sample props for every dashboard page, so the pages render in plain
Vite / Google AI Studio without the Laravel backend and look like a real,
busy Bangladeshi F-commerce shop: Bangladeshi names and districts, taka
amounts, real order statuses (Pending / Processing / Shipped / Delivered /
Returned…), Pathao / Steadfast / Paperfly / Carrybee, points balances,
14-day chart series, 12-row tables, populated cards. Nothing is empty or
zero unless the state itself requires it (a booking flash, an unconnected
token field).

**No real data.** Every person, shop and product is invented. Phones are
`017000000xx`, emails `@example.com`, images `null`, API keys / tokens /
secrets empty. This folder is safe for a public repo.

## Files

- `shared.json` — the exact shared Inertia props for a seller owner
  (`auth`, `nav`, `pointsBalance`, `sfMenu`, `notifications`,
  `sidebarCounts`, `tokenGate`, `flash`, …). See
  `../docs/frontend-contract.md` → Shared props.
- `shared-platform.json` — the same keys for a platform admin
  (`auth.context: "platform"`, platform sidebar, no wallet).
- One JSON per module (`orders.json`, `platform.json`, `finance.json`, …),
  keyed by exact Inertia component name:
  `{ "Orders/Index": { ...that page's props... }, ... }`
- `index.json` — component name → which module file holds it, its route(s),
  and which shared file to merge under it.

## How to use

Page props = `{ ...shared, ...module[component] }`. Auth pages also render
fine with the shared file merged in; in the real app a guest gets
`auth.user: null`, `nav: null` and the rest null/empty — set those to null
if you want the exact guest shell.

## Honest limits

Shapes come from the same extraction as the contract (controller prop names
+ every field the JSX reads by name). Values are plausible dummy values
chosen by field name, so a field whose real meaning is unusual can hold a
plausible-but-wrong kind of value, and a server field no JSX reads by name
may be absent. If a page crashes in preview, the fix is to add the missing
dummy field here — never to change page code to fit the mock.
