# Scalenow Bd — Every Page and Function Checklist (main 0e5df77)

Rule: no page and no function may be missing after redesign. Tick each page only when every route, form field and control below still exists and works. Source: exact code copy, so this is the real inventory, not a guess.

Totals: 112 pages, 397 route/action references, 316 named form fields, 709 buttons in page files alone.

## [ ] Account/Status
- Controls in code: 1 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /billing, /logout
- Form fields: (none named in page file)

## [ ] Ads/Dashboard
- Controls in code: 5 buttons, 4 links, 1 inputs, modal mentions 0
- Routes/actions: /ads, /ads/meta, /ads/options, /ads/record-spend, /ads/sync-all
- Form fields: (none named in page file)

## [ ] Ads/Meta
- Controls in code: 10 buttons, 2 links, 4 inputs, modal mentions 0
- Routes/actions: /ads/ad-profit, /ads/connect, /ads/disconnect, /ads/meta, /ads/options, /ads/record-spend, /ads/sync, /ads/test-connection
- Form fields: ad_account_id, token

## [ ] Ads/Platform
- Controls in code: 2 buttons, 2 links, 3 inputs, modal mentions 0
- Routes/actions: /ads/platform/${platform}/connect, /ads/platform/${platform}/disconnect, /ads/record-spend, /settings
- Form fields: advertiser_id, name, token

## [ ] Ads/Profit
- Controls in code: 0 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /ads/ad-profit, /ads/record-spend
- Form fields: (none named in page file)

## [ ] Ads/RecordSpend
- Controls in code: 2 buttons, 2 links, 6 inputs, modal mentions 0
- Routes/actions: /ads/ad-profit, /ads/record-spend, /ads/spend, /ads/spend/${r, /finance/income-expense
- Form fields: account_id, amount, campaign, note, platform, txn_date

## [ ] Auth/ConfirmPassword
- Controls in code: 1 buttons, 0 links, 1 inputs, modal mentions 0
- Routes/actions: password.confirm
- Form fields: password

## [ ] Auth/ForgotPassword
- Controls in code: 1 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: login, password.email
- Form fields: email

## [ ] Auth/Login
- Controls in code: 1 buttons, 2 links, 3 inputs, modal mentions 0
- Routes/actions: /dev-autofill, login, password.request, register
- Form fields: email, password, remember

## [ ] Auth/Register
- Controls in code: 3 buttons, 1 links, 6 inputs, modal mentions 0
- Routes/actions: login, register
- Form fields: email, mobile, name, pack_id, password, password_confirmation, shop_name

## [ ] Auth/ResetPassword
- Controls in code: 1 buttons, 0 links, 3 inputs, modal mentions 0
- Routes/actions: password.store
- Form fields: email, password, password_confirmation, token

## [ ] Auth/TotpChallenge
- Controls in code: 1 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: logout, totp.challenge.verify
- Form fields: code

## [ ] Auth/TotpSetup
- Controls in code: 1 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: logout, totp.setup.confirm
- Form fields: code

## [ ] Auth/VerifyEmail
- Controls in code: 1 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: logout, verification.send
- Form fields: (none named in page file)

## [ ] Auth/VerifyRegistration
- Controls in code: 3 buttons, 0 links, 1 inputs, modal mentions 0
- Routes/actions: logout, registration.verify.resend, registration.verify.store
- Form fields: code

## [ ] Billing/Index
- Controls in code: 6 buttons, 2 links, 3 inputs, modal mentions 0
- Routes/actions: /billing, /billing/claims, /billing/claims/${claim, /billing/pay/${claim, /pricing
- Form fields: method, sender_number, trx_id

## [ ] Billing/PaySimulation
- Controls in code: 3 buttons, 1 links, 3 inputs, modal mentions 0
- Routes/actions: /billing, /billing/pay/${claim
- Form fields: (none named in page file)

## [ ] CallCenter/Dashboard
- Controls in code: 1 buttons, 4 links, 0 inputs, modal mentions 0
- Routes/actions: /call-center/missed, /call-center/orders, /call-center/setup
- Form fields: wallet

## [ ] CallCenter/History
- Controls in code: 4 buttons, 0 links, 1 inputs, modal mentions 3
- Routes/actions: /call-center/history
- Form fields: play

## [ ] CallCenter/Inactive
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] CallCenter/Missed
- Controls in code: 4 buttons, 0 links, 1 inputs, modal mentions 11
- Routes/actions: /call-center/missed/${callbackId}/result
- Form fields: missed_result, phone

## [ ] CallCenter/Orders
- Controls in code: 4 buttons, 0 links, 4 inputs, modal mentions 0
- Routes/actions: /call-center/auto/run, /call-center/auto/settings
- Form fields: phone, zap

## [ ] CallCenter/Report
- Controls in code: 2 buttons, 0 links, 1 inputs, modal mentions 0
- Routes/actions: /call-center/reviews
- Form fields: (none named in page file)

## [ ] CallCenter/Setup
- Controls in code: 17 buttons, 2 links, 4 inputs, modal mentions 5
- Routes/actions: /call-center/dashboard, /call-center/number/shared, /call-center/package-contact, /call-center/settings/late-minutes, /call-center/staff, /call-center/staff/${target, /call-center/test-call, /hrm
- Form fields: back, check, phone, plus, trash

## [ ] Customers/Index
- Controls in code: 3 buttons, 0 links, 5 inputs, modal mentions 2
- Routes/actions: /customers, /customers/${c
- Form fields: address, district, name, phone

## [ ] Customers/Show
- Controls in code: 3 buttons, 1 links, 5 inputs, modal mentions 0
- Routes/actions: /customers, /customers/${customer, /orders/${o
- Form fields: address, area, district, email, name

## [ ] Customers/Upload
- Controls in code: 1 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: /customers/sample-csv, /customers/upload
- Form fields: file

## [ ] Dashboard
- Controls in code: 17 buttons, 3 links, 3 inputs, modal mentions 0
- Routes/actions: /billing, /dashboard, /dashboard/earnings, /work-inbox/control
- Form fields: (none named in page file)

## [ ] Delivery/InvoiceUpload
- Controls in code: 13 buttons, 0 links, 10 inputs, modal mentions 1
- Routes/actions: /delivery/allocations/${p, /delivery/invoice/confirm, /delivery/invoice/preview, /delivery/payments, /delivery/payments/propose, /delivery/pull
- Form fields: (none named in page file)

## [ ] Delivery/Ledger
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] Delivery/Parcels
- Controls in code: 11 buttons, 5 links, 16 inputs, modal mentions 1
- Routes/actions: /delivery/${p, /delivery/entries/export, /delivery/parcels, /delivery/parcels/${editor, /delivery/parcels/${id}, /orders/${p
- Form fields: (none named in page file)

## [ ] Delivery/ReadyToShip
- Controls in code: 5 buttons, 3 links, 3 inputs, modal mentions 4
- Routes/actions: /delivery/${o, /delivery/ready, /delivery/send-bulk, /orders/${o
- Form fields: (none named in page file)

## [ ] Delivery/Scan
- Controls in code: 9 buttons, 0 links, 4 inputs, modal mentions 0
- Routes/actions: /delivery/scan
- Form fields: (none named in page file)

## [ ] Finance/Accounts
- Controls in code: 5 buttons, 0 links, 6 inputs, modal mentions 0
- Routes/actions: /finance/accounts, /finance/accounts/${edit
- Form fields: active, name, opening_balance, type

## [ ] Finance/CashFlow
- Controls in code: 3 buttons, 0 links, 4 inputs, modal mentions 0
- Routes/actions: /finance/cash-flow, /finance/close-month, /finance/transactions/${x
- Form fields: (none named in page file)

## [ ] Finance/Dashboard
- Controls in code: 9 buttons, 3 links, 3 inputs, modal mentions 0
- Routes/actions: /delivery/ledger, /finance, /finance/accounts, /finance/daily-close, /finance/payout-task, /orders, /suppliers
- Form fields: name, opening_balance, type

## [ ] Finance/IncomeExpense
- Controls in code: 13 buttons, 1 links, 8 inputs, modal mentions 0
- Routes/actions: /finance/categories, /finance/categories/${c, /finance/categories/${editCat, /finance/income-expense, /finance/income-expense/export, /finance/transactions/${editTxn, /finance/transactions/${x
- Form fields: amount, category_id, kind, name, note, txn_date

## [ ] Hrm/Attendance
- Controls in code: 11 buttons, 4 links, 11 inputs, modal mentions 0
- Routes/actions: /hrm/attendance, /hrm/attendance/break, /hrm/attendance/check-in, /hrm/attendance/check-out, /hrm/attendance/export, /hrm/leaves, /hrm/shifts, /hrm/shifts/${shift
- Form fields: end_time, from_date, member_ids, name, reason, start_time, to_date

## [ ] Hrm/Dashboard
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] Hrm/Departments
- Controls in code: 9 buttons, 0 links, 11 inputs, modal mentions 0
- Routes/actions: /hrm/departments, /hrm/departments/${dept, /hrm/sops, /hrm/sops/${sop
- Form fields: department_id, head_user_id, member_ids, name, steps_text, title

## [ ] Hrm/Payroll
- Controls in code: 6 buttons, 0 links, 4 inputs, modal mentions 0
- Routes/actions: /hrm/payroll, /hrm/payroll/${run, /hrm/payroll/build, /hrm/payroll/items/${item
- Form fields: account_id, advance_cut, month, other_adjust

## [ ] Hrm/Settings
- Controls in code: 4 buttons, 0 links, 8 inputs, modal mentions 0
- Routes/actions: /hrm/holidays, /hrm/holidays/${id}, /hrm/settings
- Form fields: auto_checkout, date, late_grace, max_break, name, payroll_enabled, require_checkin, weekly_off

## [ ] Inventory/AddProduct
- Controls in code: 1 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /inventory/products
- Form fields: admin_note, alert_qty, aliases, barcode, brand_id, category_id, components, cost, featured, gallery, image, is_active, long_description, manage_stock, max_discount_pct, mode, name, offer_ends_at, offer_price, offer_starts_at, original_price, price, shipping_note, short_description, sku, stock_qty, type, variants, warranty_coverage, warranty_policy, weight, weight_unit

## [ ] Inventory/Branches
- Controls in code: 13 buttons, 0 links, 10 inputs, modal mentions 1
- Routes/actions: /inventory/branches, /inventory/branches/${b, /inventory/branches/${branch, /inventory/branches/toggle-stock, /inventory/transfers, /inventory/transfers/${tr
- Form fields: (none named in page file)

## [ ] Inventory/Dashboard
- Controls in code: 18 buttons, 2 links, 12 inputs, modal mentions 1
- Routes/actions: /g, /inventory/branches, /inventory/products, /inventory/products/${product, /inventory/products/import, /inventory/reconcile
- Form fields: (none named in page file)

## [ ] Inventory/Ledger
- Controls in code: 11 buttons, 0 links, 7 inputs, modal mentions 1
- Routes/actions: /inventory/dashboard, /inventory/ledger, /inventory/products/${productId}/adjust, /storage/
- Form fields: (none named in page file)

## [ ] Inventory/Products
- Controls in code: 36 buttons, 4 links, 15 inputs, modal mentions 9
- Routes/actions: /inventory/brands, /inventory/brands/${b, /inventory/categories, /inventory/categories/${c, /inventory/products, /inventory/products/${menu, /inventory/products/${p, /inventory/products/${product, /inventory/products/create, /inventory/products/export, /inventory/products/import, /inventory/products/template, /inventory/variants/${v, /storage/
- Form fields: components, file

## [ ] Inventory/Warranty
- Controls in code: 13 buttons, 0 links, 20 inputs, modal mentions 2
- Routes/actions: /inventory/warranty, /inventory/warranty-settings, /inventory/warranty/${claim
- Form fields: (none named in page file)

## [ ] Marketing/Automation
- Controls in code: 10 buttons, 0 links, 6 inputs, modal mentions 9
- Routes/actions: /marketing/flows/${flow, /marketing/templates, /marketing/templates/${editing, /marketing/templates/${tpl
- Form fields: (none named in page file)

## [ ] Marketing/Growth
- Controls in code: 11 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /marketing/growth, /marketing/growth/conversations/${c, /marketing/growth/tasks/${task
- Form fields: (none named in page file)

## [ ] Marketing/Report
- Controls in code: 2 buttons, 0 links, 3 inputs, modal mentions 0
- Routes/actions: /marketing/report, /marketing/report/window
- Form fields: (none named in page file)

## [ ] Marketing/Sms
- Controls in code: 2 buttons, 0 links, 3 inputs, modal mentions 0
- Routes/actions: /marketing/sms/send
- Form fields: (none named in page file)

## [ ] Messages/AiActivity
- Controls in code: 2 buttons, 4 links, 0 inputs, modal mentions 0
- Routes/actions: /messages/comment-replies/${d, /messages/comments, /messages/drafts/${d, /messages/inbox, /settings
- Form fields: (none named in page file)

## [ ] Messages/Comments
- Controls in code: 13 buttons, 4 links, 3 inputs, modal mentions 0
- Routes/actions: /messages/activity, /messages/comment-replies/${reply, /messages/comments/${c, /settings
- Form fields: (none named in page file)

## [ ] Messages/Inbox
- Controls in code: 10 buttons, 5 links, 3 inputs, modal mentions 0
- Routes/actions: /messages/conversations/${selected, /messages/drafts/${draft, /messages/inbox, /messages/panic, /orders/create, /settings, /storage/
- Form fields: body

## [ ] Module/Placeholder
- Controls in code: 0 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /dashboard
- Form fields: (none named in page file)

## [ ] Orders/AutoCall
- Controls in code: 2 buttons, 1 links, 3 inputs, modal mentions 0
- Routes/actions: /orders/autocall/log
- Form fields: minutes, order_id, outcome, phone

## [ ] Orders/AutoPick
- Controls in code: 2 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /orders, /orders/autopick/${encodeURIComponent, /orders/autopick/toggle
- Form fields: (none named in page file)

## [ ] Orders/BlockList
- Controls in code: 5 buttons, 0 links, 4 inputs, modal mentions 1
- Routes/actions: /orders/block-list, /orders/block-list/${b, /orders/block-list/cleanup
- Form fields: expires_days, reason, type, value

## [ ] Orders/Create
- Controls in code: 26 buttons, 0 links, 28 inputs, modal mentions 2
- Routes/actions: /orders
- Form fields: advance, area, attachment, customer_address, customer_email, customer_name, customer_phone, delivery_charge, delivery_method, delivery_note, discount, district, invoice_prefix, items, layout, notify_date, payment_method, preorder_reason, reference_link, shipping_note, source, tags, tpl, txn_id

## [ ] Orders/Dashboard
- Controls in code: 2 buttons, 2 links, 12 inputs, modal mentions 0
- Routes/actions: /orders, /orders/dashboard, /orders/dashboard/export
- Form fields: (none named in page file)

## [ ] Orders/Index
- Controls in code: 24 buttons, 7 links, 10 inputs, modal mentions 5
- Routes/actions: /call-center/setup, /delivery/${o, /orders, /orders/${deleteTarget, /orders/${o, /orders/bulk-status, /orders/create, /orders/export, /orders/next
- Form fields: (none named in page file)

## [ ] Orders/Invoice
- Controls in code: 2 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /orders/${order
- Form fields: (none named in page file)

## [ ] Orders/PackingSlip
- Controls in code: 2 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /delivery/ready
- Form fields: (none named in page file)

## [ ] Orders/PosIndex
- Controls in code: 4 buttons, 1 links, 3 inputs, modal mentions 0
- Routes/actions: /orders/${r, /orders/pos, /pos
- Form fields: (none named in page file)

## [ ] Orders/Preorders
- Controls in code: 3 buttons, 1 links, 2 inputs, modal mentions 0
- Routes/actions: /orders/${o, /orders/preorders, /orders/preorders/${o
- Form fields: (none named in page file)

## [ ] Orders/Show
- Controls in code: 34 buttons, 10 links, 21 inputs, modal mentions 5
- Routes/actions: /delivery/${order, /delivery/scan, /orders, /orders/${order, /orders/${orderId}/items/${item, /settings, /settings/courier-methods
- Form fields: advance_payment, cancellation_reason, cross_sale, delivery_charge, delivery_method, discount, is_preorder, note, processing_status, shipping_note, source, tags

## [ ] Orders/SuperEdit
- Controls in code: 3 buttons, 0 links, 2 inputs, modal mentions 0
- Routes/actions: /orders/super-edit, /orders/super-edit/${order
- Form fields: status

## [ ] Platform/AuditLog
- Controls in code: 0 buttons, 2 links, 0 inputs, modal mentions 0
- Routes/actions: /admin/audit-log
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Approvals
- Controls in code: 6 buttons, 0 links, 3 inputs, modal mentions 5
- Routes/actions: /admin/call-center/approvals/${review
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Audit
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Leads
- Controls in code: 3 buttons, 0 links, 1 inputs, modal mentions 0
- Routes/actions: /admin/call-center/contact-leads/${lead
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Numbers
- Controls in code: 9 buttons, 0 links, 3 inputs, modal mentions 5
- Routes/actions: /admin/call-center/number-stock, /admin/call-center/number-stock/${editing, /admin/call-center/number-stock/${removing
- Form fields: eye, plus, trash

## [ ] Platform/CallCenter/Overview
- Controls in code: 0 buttons, 2 links, 0 inputs, modal mentions 0
- Routes/actions: /admin/call-center/approvals, /admin/call-center/contact-leads, /admin/call-center/number-stock, /admin/call-center/sellers
- Form fields: check

## [ ] Platform/CallCenter/Pricing
- Controls in code: 0 buttons, 0 links, 7 inputs, modal mentions 0
- Routes/actions: /admin/call-center/packages-pricing/packages/${id}, /admin/call-center/packages-pricing/packs/${id}, /admin/call-center/packages-pricing/settings
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Sellers
- Controls in code: 12 buttons, 0 links, 4 inputs, modal mentions 7
- Routes/actions: /${d, /admin/call-center/sellers/${seller
- Form fields: (none named in page file)

## [ ] Platform/CallCenter/Usage
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /admin/call-center/usage-reports
- Form fields: (none named in page file)

## [ ] Platform/Claims
- Controls in code: 3 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: /admin/claims/${c, /admin/sellers/${c
- Form fields: admin_note

## [ ] Platform/Dashboard
- Controls in code: 0 buttons, 4 links, 0 inputs, modal mentions 0
- Routes/actions: /admin/sellers, /admin/sellers/${s, /settings
- Form fields: (none named in page file)

## [ ] Platform/SellerDetail
- Controls in code: 12 buttons, 1 links, 16 inputs, modal mentions 0
- Routes/actions: /admin/claims/${c, /admin/sellers, /admin/sellers/${seller
- Form fields: address, admin_note, amount, email, method, name, note, owner_name, package_id, phone, status_note

## [ ] Platform/Sellers
- Controls in code: 1 buttons, 1 links, 1 inputs, modal mentions 0
- Routes/actions: /admin/sellers, /admin/sellers/${s
- Form fields: (none named in page file)

## [ ] Platform/Storefronts
- Controls in code: 7 buttons, 1 links, 1 inputs, modal mentions 1
- Routes/actions: /admin/storefronts/${s, /admin/storefronts/${takedown, /admin/storefronts/reports/${r
- Form fields: note, status

## [ ] Pos/Index
- Controls in code: 8 buttons, 3 links, 5 inputs, modal mentions 0
- Routes/actions: /orders/${r, /orders/${sale, /pos
- Form fields: customer_name, customer_phone, discount, items, payment_method

## [ ] Profile/Edit
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] Purchase/Create
- Controls in code: 1 buttons, 1 links, 5 inputs, modal mentions 0
- Routes/actions: /purchases
- Form fields: date, note, supplier_id, tags

## [ ] Purchase/Dashboard
- Controls in code: 1 buttons, 7 links, 1 inputs, modal mentions 0
- Routes/actions: /purchase, /purchases, /purchases/create, /suppliers
- Form fields: (none named in page file)

## [ ] Purchase/Index
- Controls in code: 4 buttons, 5 links, 1 inputs, modal mentions 2
- Routes/actions: /purchases, /purchases/${payFor, /purchases/${r, /purchases/${row, /purchases/create, /purchases/quick
- Form fields: (none named in page file)

## [ ] Purchase/QuickStock
- Controls in code: 1 buttons, 1 links, 2 inputs, modal mentions 0
- Routes/actions: /purchases, /purchases/quick
- Form fields: date, note

## [ ] Purchase/Receive
- Controls in code: 1 buttons, 1 links, 2 inputs, modal mentions 0
- Routes/actions: /purchases, /purchases/${purchase
- Form fields: lines

## [ ] Purchase/Show
- Controls in code: 1 buttons, 4 links, 0 inputs, modal mentions 2
- Routes/actions: /purchases, /purchases/${purchase
- Form fields: (none named in page file)

## [ ] Purchase/Suppliers
- Controls in code: 8 buttons, 0 links, 9 inputs, modal mentions 5
- Routes/actions: /suppliers, /suppliers/${payFor, /suppliers/${row, /suppliers/${supplier
- Form fields: address, email, name, note, phone, terms_days

## [ ] Purchase/Voucher
- Controls in code: 2 buttons, 1 links, 0 inputs, modal mentions 0
- Routes/actions: /purchases/${purchase
- Form fields: (none named in page file)

## [ ] Reports/Call
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/call
- Form fields: (none named in page file)

## [ ] Reports/Courier
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/courier
- Form fields: (none named in page file)

## [ ] Reports/Customer
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/customer
- Form fields: (none named in page file)

## [ ] Reports/Employee
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/employee
- Form fields: (none named in page file)

## [ ] Reports/Limits
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: (none in page file; see contract)
- Form fields: (none named in page file)

## [ ] Reports/Order
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/order
- Form fields: (none named in page file)

## [ ] Reports/Pl
- Controls in code: 1 buttons, 3 links, 0 inputs, modal mentions 0
- Routes/actions: /finance/income-expense, /reports, /reports/order, /reports/pl/estimate, /reports/product
- Form fields: (none named in page file)

## [ ] Reports/Product
- Controls in code: 0 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /reports/product
- Form fields: (none named in page file)

## [ ] Settings/Index
- Controls in code: 86 buttons, 9 links, 99 inputs, modal mentions 3
- Routes/actions: /call-center/auto/toggle, /call-center/dashboard, /call-center/setup, /call-center/team, /settings/advanced, /settings/ai-behavior, /settings/ai-knowledge, /settings/ai-knowledge/${e, /settings/ai-knowledge/${entry, /settings/ai-negotiation, /settings/ai-proposals/${p, /settings/ai-reply, /settings/ai-rules, /settings/ai-rules/${rule, /settings/ai-rules/test, /settings/ai-talker, /settings/ai-talker/test, /settings/ai-training/learn, /settings/ai-training/profile, /settings/ai-training/rules, /settings/ai-training/rules/${i}, /settings/ai-training/suggestions/${i}/approve, /settings/ai-training/suggestions/${i}/reject, /settings/ai-training/teach, /settings/ai-training/test, /settings/auto-approve, /settings/business, /settings/cache-clear, /settings/channels, /settings/channels/check, /settings/deletion-logs/${l, /settings/devices/${d, /settings/devices/toggle, /settings/features-menu, /settings/finance, /settings/inventory, /settings/maintenance/rederive-stock, /settings/marketing-sms, /settings/merchant, /settings/my-channels, /settings/my-channels/check, /settings/my-channels/disconnect, /settings/order-archive, /settings/order-toggles, /settings/packages, /settings/packages/${editing, /settings/packages/${p, /settings/payment-gateway, /settings/payment-gateway/platform, /settings/pricing, /settings/registration, /settings/sms-check, /settings/sms-test, /settings/sources, /settings/sources/${r, /settings/sources/add, /settings/sources/reset, /settings/templates, /settings/totp, /storefront/connect, /support, /totp/setup
- Form fields: WooCommerce, account_number, action, active, add_balance, address, advance, angry_holding, api_key, app_id, app_secret, auto_approve_enabled, auto_approve_threshold, bank_account_name, bank_branch, body, cap_day, cap_week, category, claude_key, comment, complex_model, complex_provider, credits, currency, daily_llm_cap, debounce_seconds, default_delivery_cost, default_delivery_cost_outside, delivery_inside, delivery_outside, email, enabled, enforcement_enabled, external_id, facebook, facebook_account_id, facebook_page, facebook_page_name, facebook_token, features, free_delivery_min, gemini_key, honorific, instagram, instagram_account_id, instagram_token, instagram_username, invoice_slug, language, low_balance_threshold, match_text, max_discount, message, mode, name, normal_model, normal_provider, onboarding_fee_bdt, onboarding_fee_enabled, owner_name, parent_external_id, payment_instructions, phone, phone_number, points_per_order, price_bdt, provider, rate, reminder, reply_template, route_angry, route_long_bargain, rule, sender_id, step, timezone, tin, title, token, trade_licence, trigger_type, validity_type, verify_channel, verify_enabled, webhook_secret, website, whatsapp, whatsapp_account_id, whatsapp_phone_number, whatsapp_token, whatsapp_waba_id, working_hours

## [ ] Storefront/Connect
- Controls in code: 7 buttons, 0 links, 0 inputs, modal mentions 0
- Routes/actions: /billing, /storefront/connect/key, /storefront/connect/test-order
- Form fields: (none named in page file)

## [ ] Storefront/Editor
- Controls in code: 33 buttons, 1 links, 14 inputs, modal mentions 0
- Routes/actions: /storage/${p, /storefront/branding, /storefront/images, /storefront/pages, /storefront/pages/${page
- Form fields: (none named in page file)

## [ ] Storefront/Overview
- Controls in code: 3 buttons, 5 links, 0 inputs, modal mentions 0
- Routes/actions: /billing, /storefront/pages, /storefront/publish, /storefront/settings, /storefront/unpublish, /storefront/wizard
- Form fields: (none named in page file)

## [ ] Storefront/Pages
- Controls in code: 9 buttons, 2 links, 1 inputs, modal mentions 0
- Routes/actions: /storefront/pages, /storefront/pages/${p, /storefront/pages/${page
- Form fields: (none named in page file)

## [ ] Storefront/Published
- Controls in code: 1 buttons, 4 links, 0 inputs, modal mentions 0
- Routes/actions: /storefront, /storefront/pages
- Form fields: (none named in page file)

## [ ] Storefront/Settings
- Controls in code: 10 buttons, 0 links, 16 inputs, modal mentions 0
- Routes/actions: /storefront/domains, /storefront/domains/${d, /storefront/logo, /storefront/settings
- Form fields: address, capi_token, delivery_inside, delivery_outside, display_name, domain, facebook, footer_text, ga4_id, phone, pixel_id, return_policy, section, theme_color, whatsapp

## [ ] Storefront/Setup
- Controls in code: 6 buttons, 0 links, 1 inputs, modal mentions 0
- Routes/actions: /billing, /call-center/connect, /storefront/connect, /storefront/integrations/woo/auth-start, /storefront/wizard
- Form fields: (none named in page file)

## [ ] Storefront/Wizard
- Controls in code: 11 buttons, 1 links, 6 inputs, modal mentions 0
- Routes/actions: /billing, /storefront/availability, /storefront/connect, /storefront/logo, /storefront/onboarding, /storefront/wizard/publish
- Form fields: (none named in page file)

## [ ] WorkInbox/Control
- Controls in code: 4 buttons, 0 links, 6 inputs, modal mentions 4
- Routes/actions: /work-inbox/control, /work-inbox/tasks/${task
- Form fields: (none named in page file)

## [ ] WorkInbox/MyWork
- Controls in code: 5 buttons, 0 links, 3 inputs, modal mentions 4
- Routes/actions: /work-inbox/tasks/bulk-done
- Form fields: (none named in page file)

## [ ] WorkInbox/Settings
- Controls in code: 6 buttons, 0 links, 5 inputs, modal mentions 0
- Routes/actions: /work-inbox/settings
- Form fields: (none named in page file)

# Shared files that must also survive

## Layouts (4)
- [ ] Layouts/AppLayout.jsx
- [ ] Layouts/AuthenticatedLayout.jsx
- [ ] Layouts/GuestLayout.jsx
- [ ] Layouts/sidebar.css

## Components (24)
- [ ] Components/ApplicationLogo.jsx
- [ ] Components/Barcode128.jsx
- [ ] Components/CallCenter/CallCenterShell.jsx
- [ ] Components/CallCenter/PaymentBlock.jsx
- [ ] Components/CallCenter/Primitives.jsx
- [ ] Components/CallCenter/helpers.js
- [ ] Components/CallPanel.jsx
- [ ] Components/Checkbox.jsx
- [ ] Components/ConfirmHost.jsx
- [ ] Components/DangerButton.jsx
- [ ] Components/Dropdown.jsx
- [ ] Components/InputError.jsx
- [ ] Components/InputLabel.jsx
- [ ] Components/LanguageSwitcher.jsx
- [ ] Components/Modal.jsx
- [ ] Components/NavLink.jsx
- [ ] Components/PhoneHost.jsx
- [ ] Components/PrimaryButton.jsx
- [ ] Components/PushControl.jsx
- [ ] Components/ResponsiveNavLink.jsx
- [ ] Components/SecondaryButton.jsx
- [ ] Components/SendCourierModal.jsx
- [ ] Components/Spinner.jsx
- [ ] Components/TextInput.jsx

## lib (7)
- [ ] lib/code128.js
- [ ] lib/confirm.js
- [ ] lib/i18n.js
- [ ] lib/money.js
- [ ] lib/phone.js
- [ ] lib/push.js
- [ ] lib/withI18n.jsx
