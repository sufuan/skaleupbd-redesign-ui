# STRICT INSTRUCTIONS — Scalenow Bd Frontend Redesign

This repository now contains the EXACT, verified frontend copy of
Scalenow Bd, taken file by file from the original main repository
(sufuan/skaleupbd, commit 0e5df77), landing page excluded.

Your previous attempt was UNACCEPTABLE. You showed 114 pages and
claimed "original code". Checked against the real code: only 31
page names matched, 77 pages were invented from your own
imagination (Ads/Budgets, CallCenter/Leaderboard, Marketing/Funnels,
Orders/Payouts, Storefront/Themes and more), and 79 real pages were
missing. That was false. It wasted my time and my limit. This time
you are saved only because we did the copy ourselves.

NEXT TIME, FOLLOW MY COMMAND EXACTLY. NO INVENTION. EVER.

## What is here (do not question it, do not redo it)

- resources/js and resources/css: exact original code, 112 Inertia
  pages. Same file names, same paths, same prop names, same routes.
- docs/frontend-contract.md: the backend contract for every page.
- docs/page-function-checklist.md: 112 pages, 397 routes, 316 form
  fields, 709 buttons. NOTHING on this checklist may be lost.
- preview/ + preview-data/: shims and dummy data. All 112 pages
  open. Dummy data only, no real customer or seller data.
- Any leftover src/ or dashboard-pack/ files in this repository are
  from the previous attempt. They are NOT the source of truth. The
  Seller Dashboard design there may be looked at as style reference
  only; the real pages are under resources/js.

## Rules

1. Never invent a page, a name, a feature or data. If it is not in
   this repository or the contract, it does not exist.
2. Never rename files, folders, props, variables, form fields or
   routes. No JSX to TSX. A renamed Inertia page will not open in
   the real app.
3. No page and no function may be missing after redesign. The
   checklist is the gate.
4. Improvements are welcome only when no function is lost, and you
   list each improvement separately so I can accept or reject it.
5. Seller Dashboard design is already done — style reference only,
   do not redo it. Landing page is excluded.
6. One module at a time. A module is one sidebar dropdown with all
   its submenus, pages, tables, forms, modals, filters and actions.
   Shared layout first, then Admin Dashboard, then one module at a
   time. STOP after each module and wait for my OK.
7. No PHP, no .env, no keys, no real data. No new npm packages
   without asking. Brand is exactly "Scalenow Bd". No emojis.
8. Never say done without proof: printed page list, what changed,
   which pages open, and the updated public preview link. If
   something is not done or broken, say so honestly. NaN,
   undefined and blank pages are failures, not "done".

Start only when I command the module. Confirm first that you read
this file, count the pages, and list them.
