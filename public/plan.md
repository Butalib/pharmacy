# Nested purchases routes + slash title

## Request
Put purchases and returns under nested child routes with one shell header titled `إدارة المشتريات / إدارة المرتجعات` instead of stacking separate page titles.

## Files
- `pages/purchases/purchases-shell/*` — shared shell (title, actions, sub-nav, outlet)
- `pages/purchases/purchases-module.ts` — nest `''` and `returns` under shell
- `pages/purchases/purchases/*` — strip duplicate header/sub-nav
- `pages/purchases/purchase-returns/*` — strip duplicate header/sub-nav
- `core/models/purchases/copy.ts` — retTitle = إدارة المرتجعات

## Steps
1. Shell with slash title + create/export + sub-nav + router-outlet
2. Child routes: `''` → Purchases, `returns` → PurchaseReturns
3. Keep `new` / `:id` / `:id/edit` as siblings of the shell
4. Remove stacked headers from list and returns pages
5. Build verify
