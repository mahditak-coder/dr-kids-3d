# ماتریس ردیابی خواسته‌ها (Requirements Traceability)

> نقش: `product_manager` · مرحله: `request` · تاریخ: 2026-12-10
> هر خواسته صریح کاربر به شاهد در کد/تست متصل شده است. «شاهد» یعنی فایل یا تست واقعی، نه ادعا.

| # | خواسته کاربر | وضعیت | شاهد در کد | شاهد در تست |
|---|---|---|---|---|
| R-1 | بازی سه‌بعدی | ✅ دارد | `public/js/scene.mjs` (Three.js، اتاق، خرس، ابزار، Raycasting) · `public/vendor/three.module.min.js` | `assets.test.mjs`: «3D engine is vendored locally with its MIT license» |
| R-2 | دکتری (تم پزشکی) | ✅ دارد | ۸ ابزار پزشکی در `levels.mjs` (`TOOL_LABELS`) | `logic.test.mjs`: «there are exactly five levels, each with a playable sequence» |
| R-3 | برای کودکان زیر ده سال | ✅ طراحی شده | بدون باخت در `logic.mjs` · ستاره همیشه ≥ ۱ · متن ساده فارسی | `logic.test.mjs`: «many mistakes give one star, never zero» · «a wrong body part is a mistake but never a dead end» |
| R-4 | پنج مرحله | ✅ دارد | `LEVELS` در `levels.mjs` (۵ شیء) | `logic.test.mjs`: `assert.equal(LEVELS.length, 5)` |
| R-5 | رابط فارسی | ✅ دارد | `index.html` با `lang="fa" dir="rtl"` و متن فارسی · پیام‌های `logic.mjs` | `logic.test.mjs`: «progress reports level and step positions» (پیام‌ها و برچسب‌های فارسی) |
| R-6 | لمسی | ✅ دارد | `scene.mjs` خط ۷۸: `pointerdown` (پوشش لمس و ماوس) | — (بررسی کد؛ تست مرورگر واقعی لمس وجود ندارد) |
| R-7 | ماوسی | ✅ دارد | همان `pointerdown` · دکمه‌های `click` در `ui.mjs` | — (بررسی کد) |
| R-8 | صدا | ✅ دارد | `public/js/audio.mjs` (Web Audio + `speechSynthesis` + دکمه قطع صدا) | — (بررسی کد؛ تست خودکار صدا وجود ندارد) |
| R-9 | بازخورد مثبت | ✅ دارد | پیام‌های مثبت در `logic.mjs` («آفرین!»، «عالی بود!») · ستاره‌ها · `success`/`levelup` | `logic.test.mjs`: «a child can finish all five levels and earn all stars» (۱۵ ستاره) |

## خلاصه شواهد

- **تست خودکار**: `npm test` → ۱۵ تست، ۱۵ موفق، ۰ ناموفق (`test-results.json`، `test-output.log`).
- **بسته تحویل**: `dist/dr-kids-3d-1.0.0.tgz` · هش `ad3e3ffd…8c15` در `build-report.json` و `SHA256SUMS`.
- **مرورگر واقعی (اجرا شد در 2026-12-10)**: سرور محلی روی `127.0.0.1:4317` و Chromium headless (`--dump-dom`). نتیجه: صفحه با عنوان «خرس تب دارد | دکتر کوچک» بارگذاری شد، HUD «مرحله ۱ از ۵» و راهنمای فارسی «دماسنج را از سینی بردار» رندر شدند و خطای JavaScript در ماژول‌ها دیده نشد.
  - **محدودیت**: WebGL در Chromium headless این محیط در دسترس نبود (`Error creating WebGL context`)، بنابراین مسیر جایگزین در `main.mjs` فعال شد. خود صحنه سه‌بعدی در مرورگر واقعی گرافیکی هنوز شاهد ندارد → **NOT TESTED** برای رندر سه‌بعدی، **PASS** برای بارگذاری صفحه و رابط فارسی.
- **مرورگر واقعی، اجرای دوم (مرحله `needs_analysis`، 2026-12-10)**: سرور محلی روی `127.0.0.1:4318` و Chromium headless. نتیجه: همان صفحه فارسی رندر شد و این بار یک `<canvas data-engine="three.js r169">` ساخته شد (WebGL نرم‌افزاری/SwiftShader). DOM در `evidence/needs-analysis/browser-dom.html` و لاگ در `evidence/needs-analysis/chromium-console.log` ذخیره شده‌اند.
  - **محدودیت**: با GPU واقعی دستگاه آزمایش نشده؛ رندر نرم‌افزاری شاهد «ساخت صحنه» است، نه کیفیت ظاهری.

## شکاف‌های شاهد (صادقانه)

1. لمس واقعی روی دستگاه لمسی و ماوس با تست خودکار بررسی نشده است.
2. پخش صدا و خواندن گفتار Persian در همه مرورگرها تضمین نیست و آزمایش خودکار ندارد.
3. تجربه واقعی کودک (بازی‌پذیری، فهم راهنما) نیازمند آزمون انسانی است.
4. کیفیت زیبایی‌شناسی صحنه سه‌بعدی ارزیابی هنری نشده است.
5. **رندر سه‌بعدی در مرورگر واقعی**: در Chromium headless این محیط WebGL در دسترس نبود؛ صحنه روی دستگاه با GPU باید دستی بررسی شود.

هیچ یک از این شکاف‌ها خواسته صریح کارفرما را رد نمی‌کند، اما پیش از ادعای «آماده تحویل نهایی» باید بسته شوند یا صریحاً به کارفرما اعلام شوند.
