# خطة: طبقة صلاحيات تفصيلية

المرجع: `front/pharmac/src/data/pharmacySeed.js` — `OWNER_PERMISSIONS` / `DEFAULT_EMPLOYEE_PERMISSIONS`.

## القرار المعماري

- `core/models/auth/permissions.ts` — نوع + ثابتان
- `core/service/permission.service.ts` — `permissions()` / `can(key)` / `cashierLimits()` عبر `AuthService.isOwner()`
- أنماط: DIP، Exceptions على الطفرات، Observer للأعلام في القوائم

## الربط

- POS: خصومات من `cashierLimits`
- History: `canProcessReturn`
- Products: إنشاء/تعديل/`canViewPurchasePrice`
- Suppliers: إنشاء/تعديل/تعطيل
- Purchases: `canViewPurchaseCosts`
- Inventory: `canViewCosts` + `canApproveAdjustment`
