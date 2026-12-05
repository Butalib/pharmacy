# Rename pharmacy brand to تست

## Request
Remove any pharmacy brand name and replace it with `تست`.

## Files
- `src/index.html` — document title
- `src/app/pages/layout/layout/sidebar/sidebar.html` — sidebar brand
- `src/app/core/models/auth/login-copy.ts` — login pharmacyName (en/ar)
- `src/app/core/models/pos/sale.ts` — receipt pharmacy name

## Steps
1. Replace `Al-Shifa Care Pharmacy` / `صيدلية الشفاء كير` with `تست` in the four places above
2. Leave generic copy that says «الصيدلية» as a system word, not a brand
