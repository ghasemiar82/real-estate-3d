'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Eye, Pencil, Plus, Trash2, View } from 'lucide-react';
import type { VirtualTour } from '@/types/tour';
import { deleteListing, saveListing } from '@/lib/saveListing';
import { hasTour, numberFa, publishIssue } from '@/lib/listings';
import SceneImage from '../SceneImage';

export default function Dashboard({ tours }: { tours: VirtualTour[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState<{ id: string; message: string }>();
  async function change(tour: VirtualTour, remove = false) {
    const publishing = tour.status === 'draft';
    if (remove && !confirm(`«${tour.title}» با تمام تصاویر حذف شود؟`)) return;
    if (!remove && publishing && publishIssue(tour)) {
      router.push(`/panel/${tour.id}?publish=1`);
      return;
    }
    setError(undefined);
    setBusy(tour.id);
    try {
      if (remove) await deleteListing(tour);
      else await saveListing({ ...tour, status: publishing ? 'published' : 'draft' });
      location.reload();
    } catch (err) {
      setError({ id: tour.id, message: err instanceof Error ? err.message : 'عملیات انجام نشد.' });
      setBusy('');
    }
  }
  return <main className="wrap narrow section">
    <p className="eyebrow">پنل آگهی‌دهنده</p><h1>آگهی‌های من</h1>
    <p>مدیریت آگهی‌ها به این مرورگر متصل است. با حذف کوکی‌ها دسترسی ویرایش را از دست می‌دهید.</p>
    {!tours.length && <div className="empty"><View size={38}/><h2>اولین ملک خود را ثبت کنید</h2>
      <p>مشخصات را بنویسید و عکس‌های معمولی یا ۳۶۰ درجه را اضافه کنید. برای دیدن نتیجه قبل از انتشار، پیش‌نویس را ذخیره کنید.</p>
      <Link className="btn" href="/panel/new"><Plus/>ثبت اولین ملک</Link>
    </div>}
    {tours.map(t => <article key={t.id} className="panel-item">
      <div className="row"><div className="thumb">{t.scenes[0] ? <SceneImage scene={t.scenes[0]}/> : <View/>}</div>
        <div><small>{t.status === 'published' ? 'منتشرشده' : 'پیش‌نویس'} · {numberFa(t.scenes.length)} فضا</small><h3>{t.title}</h3><p>{t.neighborhood} · {t.priceText}</p></div>
      </div>
      <div className="row">
        <Link href={`/panel/${t.id}`}><Pencil/>ویرایش</Link>
        {!!t.scenes.length && <>{hasTour(t) && <Link href={`/editor?id=${t.id}`}><View/>ویرایش تور</Link>}
          <Link href={t.status === 'published' ? `/property/${t.id}` : `/tour/${t.id}`}><Eye/>{t.status === 'published' ? 'مشاهده آگهی' : 'پیش‌نمایش'}</Link></>}
        <button disabled={!!busy} onClick={() => change(t)} className="btn outline">{t.status === 'published' ? 'توقف انتشار' : 'انتشار'}</button>
        <button disabled={!!busy} aria-label="حذف آگهی" className="icon danger" onClick={() => change(t, true)}><Trash2/></button>
      </div>
      {busy === t.id && <p role="status">در حال اعمال تغییرات…</p>}
      {error?.id === t.id && <p role="alert">{error.message}</p>}
    </article>)}
    <Link className="text-action" href="/editor">تمرین ساخت تور با ملک نمونه</Link>
  </main>;
}
