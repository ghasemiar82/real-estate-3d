# مشخصات فنی و دستورالعمل ساخت پریویو سامانه تور مجازی ۳۶۰ املاک (الهام‌گرفته از Kuula)

لطفاً بر اساس این مستند، یک اپلیکیشن وب مدرن با **Next.js (App Router)** و **TypeScript** برای نمایش و ساخت تورهای مجازی ۳۶۰ درجه املاک (مشابه پلتفرم Kuula) پیاده‌سازی کن. زبان رابط کاربری **فارسی (RTL)** و طراحی مدرن، مینیمال و شیشه‌ای (Glassmorphism) روی فضای سه‌بعدی باشد.

---

## ۱. فایل‌های ورودی (Assets)

دو عکس پانورامای ۳۶۰ درجه (Equirectangular) در مسیر زیر قرار دارند (اگر فرمت فایل‌ها `.jpg` بود، در کد به راحتی قابل تغییر باشد):

* `public/panoramas/cayley_interior.webp` -> استفاده به عنوان **«سالن پذیرایی و نشیمن»**
* `public/panoramas/relax_inn_seaview_suite.webp` -> استفاده به عنوان **«اتاق خواب مستر با ویو دریا»**

---

## ۲. استک فنی و پکیج‌ها (Tech Stack)

* **Framework:** Next.js 15+ (App Router), React, TypeScript
* **Styling:** Tailwind CSS (با پشتیبانی کامل RTL و فونت `Vazirmatn` از `next/font/google`)
* **Icons:** `lucide-react`
* **360 Viewer Engine:**
  * `@photo-sphere-viewer/core`
  * `@photo-sphere-viewer/markers-plugin`

نصب پکیج‌ها:

```bash
npm install @photo-sphere-viewer/core @photo-sphere-viewer/markers-plugin lucide-react
```

---

## ۳. ساختار پوشه‌ها (Folder Structure)

```text
src/
├── app/
│   ├── layout.tsx                  # تنظیمات dir="rtl"، فونت Vazirmatn و متادیتا
│   ├── page.tsx                    # صفحه اصلی (معرفی ملک نمونه + ورود به تور و ادیتور)
│   ├── tour/
│   │   └── [id]/
│   │       └── page.tsx            # صفحه تمام‌صفحه پلیر تور ۳۶۰ (شبیه Kuula)
│   └── editor/
│       └── page.tsx                # استودیو ساده ساخت و ویرایش Hotspotها
├── components/
│   ├── tour/
│   │   ├── TourViewerWrapper.tsx   # لود با dynamic(..., { ssr: false })
│   │   ├── TourCanvas.tsx          # کامپوننت اصلی Photo Sphere Viewer
│   │   ├── FloorPlanWidget.tsx     # پلان دوبعدی SVG تعاملی + رادار چرخان زاویه دید
│   │   ├── SceneSwitcherBar.tsx    # نوار پایین برای جابه‌جایی سریع بین اتاق‌ها
│   │   └── AgentFloatingCard.tsx   # کارت شیشه‌ای مشخصات ملک و دکمه تماس مشاور
│   └── editor/
│       └── TourEditorStudio.tsx    # محیط کلیک روی پانوراما برای افزودن Hotspot جدید
├── data/
│   └── mockTour.ts                 # دیتای اولیه تور با ۲ اتاق و Hotspotهای پیش‌فرض
├── lib/
│   └── tourStorage.ts              # ذخیره و خواندن تغییرات ادیتور از localStorage
└── types/
    └── tour.ts                     # تایپ‌های TypeScript
```

---

## ۴. ساختار داده (Data Types & Mock Data)

```typescript
// src/types/tour.ts
export type HotspotType = 'navigation' | 'info';

export interface TourHotspot {
  id: string;
  type: HotspotType;
  label: string;
  description?: string;        // فقط برای نوع info
  targetSceneId?: string;      // فقط برای نوع navigation
  yaw: number;                 // رادیان
  pitch: number;               // رادیان
}

export interface TourScene {
  id: string;
  title: string;
  panoramaUrl: string;
  floorPlanPos: { x: number; y: number }; // درصد روی پلان SVG (0 تا 100)
  northOffset: number;         // درجه برای هم‌جهت کردن رادار با پلان
  hotspots: TourHotspot[];
}

export interface VirtualTour {
  id: string;
  title: string;
  neighborhood: string;
  area: number;
  priceText: string;
  agentName: string;
  agentPhone: string;
  scenes: TourScene[];
}
```

### دیتای پیش‌فرض (`src/data/mockTour.ts`):

* **اتاق اول (`living-room`):**
  * عنوان: «سالن پذیرایی و نشیمن»
  * عکس: `/panoramas/cayley_interior.webp`
  * مختصات پلان: `{ x: 32, y: 55 }` | `northOffset: 0`
  * هات‌اسپات‌ها:
    1. نوع `navigation` با عنوان «ورود به اتاق مستر» به `targetSceneId: 'master-bedroom'` در `{ yaw: 0.9, pitch: -0.1 }`
    2. نوع `info` با عنوان «نورگیر جنوبی» و توضیح «پنجره‌های قدی دوجداره با نور مستقیم روز» در `{ yaw: -0.6, pitch: 0.15 }`
* **اتاق دوم (`master-bedroom`):**
  * عنوان: «اتاق خواب مستر»
  * عکس: `/panoramas/relax_inn_seaview_suite.webp`
  * مختصات پلان: `{ x: 72, y: 42 }` | `northOffset: 90`
  * هات‌اسپات‌ها:
    1. نوع `navigation` با عنوان «بازگشت به پذیرایی» به `targetSceneId: 'living-room'` در `{ yaw: -2.0, pitch: -0.05 }`

---

## ۵. نیازمندی‌های دقیق هر صفحه و کامپوننت

### الف) صفحه اصلی (`src/app/page.tsx`)

* یک صفحه لندینگ تمیز و مدرن با تم تیره/روشن شیک.
* نمایش کارت ملک نمونه با مشخصات (متراژ، محله، قیمت) و دو دکمه اصلی:
  1. **«شروع بازدید ۳۶۰ درجه»** -> لینک به `/tour/demo`
  2. **«ورود به ادیتور تور (Studio)»** -> لینک به `/editor`

### ب) پلیر تور مجازی (`src/app/tour/[id]/page.tsx`)

باید تمام‌صفحه (`h-screen w-screen overflow-hidden`) و بسیار روان باشد:

1. **موتور Photo Sphere Viewer (`TourCanvas.tsx`):**
   * حتماً با `next/dynamic` و `{ ssr: false }` لود شود تا خطای SSR ندهد.
   * فایل‌های CSS کتابخانه (`@photo-sphere-viewer/core/index.css` و `@photo-sphere-viewer/markers-plugin/index.css`) ایمپورت شوند.
   * هنگام کلیک روی Hotspot از نوع `navigation`، با انیمیشن نرم (`transition: true`) به اتاق مقصد برود.
   * هنگام کلیک روی Hotspot از نوع `info`، یک کارت پاپ‌آپ شیک با عنوان و توضیحات نمایش دهد.
   * قابلیت **چرخش خودکار (Auto-rotate)** با یک دکمه Toggle و دکمه **تمام‌صفحه (Fullscreen)**.
2. **پلان دوبعدی تعاملی (`FloorPlanWidget.tsx`):**
   * قرارگیری در گوشه پایین-راست (در موبایل قابل جمع شدن با یک دکمه آیکون نقشه باشد تا جلوی دید را نگیرد).
   * یک SVG تمیز شبیه نقشه معماری دو اتاقه (پذیرایی + اتاق مستر).
   * روی هر اتاق یک پین دایره‌ای قابل کلیک وجود دارد.
   * برای اتاق فعال، یک **مخروط دید (Radar Cone)** نیمه‌شفاف آبی نمایش داده شود که به صورت زنده با رویداد `position-updated` از ویوئر (`deg = (yaw * 180) / Math.PI + scene.northOffset`) بچرخد.
3. **نوار جابه‌جایی اتاق‌ها (`SceneSwitcherBar.tsx`):**
   * در پایین-وسط صفحه به شکل شیشه‌ای (Glassmorphism) نام اتاق‌ها را نمایش دهد تا کاربر علاوه بر Hotspot و پلان، از آنجا هم بتواند بین اتاق‌ها جابه‌جا شود.
4. **کارت شناور بالا-راست (`AgentFloatingCard.tsx`):**
   * نمایش عنوان ملک، محله، دکمه بازگشت به صفحه اصلی، و دکمه باز کردن ادیتور برای همین تور.

### ج) استودیو ادیتور ساده (`src/app/editor/page.tsx`)

یک محیط کاربردی شبیه ادیتور Kuula که بدون نیاز به بک‌اند روی `localStorage` کار کند:

* **نوار بالا:** انتخاب اتاق فعلی برای ویرایش، دکمه «بازنشانی به پیش‌فرض»، دکمه «ذخیره» و دکمه «پیش‌نمایش تور» (رفتن به `/tour/demo`).
* **حالت افزودن Hotspot:** کاربر دکمه «افزودن نقطه جدید (Hotspot)» را فعال می‌کند، سپس روی هر جای عکس ۳۶۰ کلیک می‌کند.
  * رویداد `click` در Photo Sphere Viewer مختصات `{ yaw, pitch }` نقطه کلیک‌شده را می‌گیرد.
  * یک مودال باز می‌شود که کاربر در آن نوع نقطه (`navigation` یا `info`)، عنوان، اتاق مقصد (یا متن توضیح) را وارد و ثبت می‌کند.
* **لیست Hotspotهای اتاق فعلی (سایدبار):** امکان مشاهده و حذف هر Hotspot.
* **ذخیره‌سازی:** تمام تغییرات از طریق `src/lib/tourStorage.ts` در `localStorage` ذخیره می‌شوند و صفحه `/tour/demo` در صورت وجود دیتا در `localStorage` آن را نمایش می‌دهد (در غیر این صورت از `mockTour.ts` می‌خواند).

---

## ۶. نکات فنی مهم برای جلوگیری از باگ

1. **مدیریت Lifecycle در React Strict Mode:** در `useEffect` ساخت `Viewer`، حتماً در تابع Cleanup متد `viewer.destroy()` صدا زده شود و `ref` پاک شود تا دو پلیر روی هم رندر نشوند.
2. **استایل Markerها:** برای Hotspotهای `navigation` از یک دکمه دایره‌ای/کپسولی سفید-آبی با افکت Pulse و آیکون فلش استفاده شود تا حس واقعی حرکت در فضا (مثل Kuula) را منتقل کند.
3. **ریسپانسیو بودن:** تجربه کاربری در موبایل (لمس و چرخش با انگشت) باید کاملاً روان باشد و المان‌های HUD روی هم نیفتند.
