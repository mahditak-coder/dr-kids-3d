# شواهد مرحله `architecture`

> نقش: `architect` · تاریخ: 2026-12-10 · پروژه: Dr Kids 3D (`1.0.0`)

این پوشه شواهد ماشین‌خوان سند `architecture.md` را نگه می‌دارد.

| فایل | چیست | نتیجه |
|---|---|---|
| `npm-test.log` | خروجی کامل `npm test` در همین مرحله | ۱۵ تست، ۱۵ موفق، ۰ ناموفق، `EXIT_CODE=0` |
| `source-inventory.sha256` | هش SHA-256 فایل‌های مرجع سند (کد، تست، سرور، پیکربندی) | با `sha256sum -c` قابل بازبینی |

هش سند معماری: `architecture.md` = `6e3787f5123a6992ce4e40745bc617f429e53a51c31b8972d09283d9e6dadf3b`

## بازتولید

```bash
cd company-data/projects/dr-kids-3d-634912
mkdir -p evidence/architecture
{ npm test 2>&1; echo "EXIT_CODE=$?"; } | tee evidence/architecture/npm-test.log
sha256sum evidence/architecture/npm-test.log public/index.html public/css/style.css \
  public/js/*.mjs server.mjs package.json test/unit/logic.test.mjs \
  test/integration/assets.test.mjs | tee evidence/architecture/source-inventory.sha256
sha256sum -c evidence/architecture/source-inventory.sha256
```

## محدودیت

این شواهد فقط اجرای تست‌های Node را اثبات می‌کند. رندر سه‌بعدی روی GPU، لمس/صدا روی دستگاه واقعی، کارایی و آزمون انسانی در این مرحله انجام نشده‌اند و در سند با وضعیت `NOT TESTED` اعلام شده‌اند.
