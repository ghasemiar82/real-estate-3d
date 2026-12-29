import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Compass,
  Layers,
  MapPin,
  Maximize2,
  Radar,
  SlidersHorizontal,
} from 'lucide-react';
import { MOCK_TOUR } from '@/data/mockTour';
import { toPersianDigits } from '@/lib/markers';

export default function HomePage() {
  const heroScene = MOCK_TOUR.scenes[0];

  const features = [
    {
      icon: Compass,
      title: 'تجربه تمام‌صفحه و روان',
      description: 'جابه‌جایی نرم بین اتاق‌ها با انیمیشن انتقال، زوم آزاد و چرخش خودکار دقیق.',
    },
    {
      icon: Radar,
      title: 'پلان دوبعدی با رادار زنده',
      description: 'نمایش زاویه دید لحظه‌ای کاربر روی نقشه معماری و سوییچ مستقیم با کلیک روی هر اتاق.',
    },
    {
      icon: SlidersHorizontal,
      title: 'استودیو ساخت هات‌اسپات',
      description: 'روی هر نقطه از تصویر ۳۶۰ کلیک کنید، نقطه انتقال یا نکته اطلاعاتی بسازید و ذخیره کنید.',
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-950 text-slate-100">
      {/* Ambient backdrop built from real panorama */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image
          src={heroScene.panoramaUrl}
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-105 object-cover opacity-28 blur-sm"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface-950/70 via-surface-950/86 to-surface-950" />
      </div>

      {/* Top Glass Header */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
            <Compass className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-[17px] font-bold text-white">نما۳۶۰</span>
            <span className="block text-[11px] text-slate-400">سامانه تور مجازی املاک</span>
          </div>
        </div>

        <Link
          href="/editor"
          className="glass-panel inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] font-medium text-slate-200 transition hover:border-sky-400/40 hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
          <span>استودیو ادیتور</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 pt-6 pb-20 sm:px-8 sm:pt-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Intro copy + actions */}
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3 py-1 text-[11.5px] font-medium text-sky-200">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              پیش‌نمایش تعاملی آماده اجرا
            </span>

            <h1 className="mt-5 text-[34px] leading-[1.32] font-bold tracking-tight text-white sm:text-[42px]">
              بازدید ۳۶۰ درجه ملک،
              <span className="block text-sky-300">سریع، شفاف و قابل ویرایش.</span>
            </h1>

            <p className="mt-4 text-[14.5px] leading-8 text-slate-300">
              وارد تور مجازی تمام‌صفحه شوید، با پلان هوشمند و رادار جهت دید در فضا جابه‌جا شوید و با
              استودیو ادیتور، هات‌اسپات‌های دلخواهتان را مستقیم روی تصویر ثبت کنید.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/tour/${MOCK_TOUR.id}`}
                className="inline-flex items-center gap-2.5 rounded-xl bg-sky-500 px-6 py-3 text-[14px] font-semibold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
              >
                <span>شروع بازدید ۳۶۰ درجه</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/editor"
                className="glass-panel inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[14px] font-medium text-white transition hover:border-white/30"
              >
                <SlidersHorizontal className="h-4 w-4 text-sky-300" />
                <span>ورود به ادیتور تور</span>
              </Link>
            </div>
          </div>

          {/* Featured Property Glass Card */}
          <div className="lg:col-span-7">
            <div className="glass-panel-strong overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                <Image
                  src={heroScene.panoramaUrl}
                  alt={MOCK_TOUR.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-950/90 via-transparent to-surface-950/20" />

                <div className="absolute right-4 top-4 flex items-center gap-2">
                  <span className="glass-panel rounded-full px-3 py-1 text-[11px] font-semibold text-white">
                    تور تعاملی ۳۶۰°
                  </span>
                  <span className="rounded-full bg-sky-500/90 px-3 py-1 text-[11px] font-semibold text-slate-950">
                    {toPersianDigits(MOCK_TOUR.scenes.length)} فضا
                  </span>
                </div>

                <Link
                  href={`/tour/${MOCK_TOUR.id}`}
                  className="group absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/75 px-4 py-2 text-[12px] font-semibold text-white backdrop-blur-md transition hover:border-sky-400 hover:bg-sky-500 hover:text-slate-950"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>اجرای تمام‌صفحه</span>
                </Link>
              </div>

              <div className="p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-[20px] font-bold text-white">{MOCK_TOUR.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-sky-400" />
                      <span>{MOCK_TOUR.neighborhood}</span>
                    </p>
                  </div>
                  <div className="text-right sm:text-left">
                    <span className="block text-[11px] text-slate-400">قیمت پیشنهادی</span>
                    <span className="mt-0.5 block text-[19px] font-bold tabular-nums text-sky-300">
                      {MOCK_TOUR.priceText}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-[13px]">
                  <div className="rounded-xl bg-white/[0.04] p-3">
                    <span className="block text-[11px] text-slate-400">متراژ</span>
                    <span className="mt-1 block font-semibold tabular-nums text-white">
                      {toPersianDigits(MOCK_TOUR.area)} متر
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-3">
                    <span className="block text-[11px] text-slate-400">تعداد اتاق</span>
                    <span className="mt-1 block font-semibold tabular-nums text-white">
                      {toPersianDigits(MOCK_TOUR.rooms)} خواب
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-3">
                    <span className="block text-[11px] text-slate-400">موقعیت</span>
                    <span className="mt-1 block font-semibold text-white">{MOCK_TOUR.floor}</span>
                  </div>
                </div>

                {/* Scene thumbnails preview */}
                <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
                  <Layers className="h-4 w-4 shrink-0 text-slate-400" />
                  <div className="flex flex-wrap items-center gap-2">
                    {MOCK_TOUR.scenes.map((scene) => (
                      <Link
                        key={scene.id}
                        href={`/tour/${MOCK_TOUR.id}`}
                        className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11.5px] text-slate-200 transition hover:border-sky-400/45 hover:bg-sky-500/15"
                      >
                        {scene.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 crisp platform pillars */}
        <section className="mt-16 grid grid-cols-1 gap-4 md:grid-cols-3">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="glass-panel rounded-2xl p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/12 text-sky-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15.5px] font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-7 text-slate-300">{item.description}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
