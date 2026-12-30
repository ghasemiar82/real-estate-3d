'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Trash2 } from 'lucide-react';
import type { VirtualTour } from '@/types/tour';
import { latinDigits, newSceneId, numberFa, priceLabel, publishIssue } from '@/lib/listings';
import { saveListing } from '@/lib/saveListing';

const steps = ['مشخصات ملک', 'تصاویر ملک', 'بررسی و انتشار'];

export default function ListingForm({ initial, publishing }: { initial: VirtualTour; publishing: boolean }) {
  const [tour, setTour] = useState(initial);
  const [target, setTarget] = useState(() => publishing ? publishIssue(initial) : undefined);
  const [step, setStep] = useState(target?.step ?? 0);
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const files = useRef(new Map<string, File>());
  const [urls] = useState(() => new Set<string>());
  const router = useRouter();
  const dirty = tour !== initial;
  const issue = publishIssue(tour);
  const invalid = target && issue?.field === target.field ? target.field : undefined;

  useEffect(() => {
    if (!target) return;
    const input = form.current?.elements.namedItem(target.field);
    if (input instanceof HTMLInputElement) {
      input.focus({ preventScroll: true });
      input.scrollIntoView({ block: 'center' });
    }
  }, [target]);

  useEffect(() => () => urls.forEach(url => URL.revokeObjectURL(url)), [urls]);

  useEffect(() => {
    if (!dirty || busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy]);

  function changeStep(index: number) {
    setStep(index);
    setTarget(undefined);
    setError('');
    window.scrollTo(0, 0);
  }

  function focusIssue() {
    if (!issue) return;
    setStep(issue.step);
    setTarget(issue);
    setError('');
  }

  function addImages(images: File[]) {
    const scenes = [...tour.scenes];
    const bytes = [...files.current.values(), ...images].reduce((sum, file) => sum + file.size, 0);
    if (bytes > 40 * 1024 * 1024) return setError('حجم کل تصاویر جدید بیشتر از ۴۰ مگابایت است. بخشی را اکنون و بقیه را بعد از ذخیره اضافه کنید.');
    if (scenes.length + images.length > 12 || images.some(f => f.size > 12 * 1024 * 1024)) {
      return setError('حداکثر ۱۲ تصویر، هر کدام تا ۱۲ مگابایت مجاز است.');
    }
    for (const file of images) {
      const id = newSceneId();
      const url = URL.createObjectURL(file);
      urls.add(url);
      files.current.set(id, file);
      scenes.push({
        id, title: file.name.replace(/\.[^.]+$/, '').slice(0, 100), panoramaUrl: url,
        floorPlanPos: { x: 15 + (scenes.length % 4) * 23, y: 18 + Math.floor(scenes.length / 4) * 31 },
        northOffset: 0, hotspots: [],
      });
    }
    setTour({ ...tour, scenes });
    setError('');
  }

  function removeScene(id: string) {
    if (!files.current.has(id) && !confirm('این فضا و نقاط متصل به آن هنگام ذخیره حذف شوند؟')) return;
    const url = tour.scenes.find(scene => scene.id === id)?.panoramaUrl;
    if (url && urls.delete(url)) URL.revokeObjectURL(url);
    files.current.delete(id);
    setTour({ ...tour, scenes: tour.scenes.filter(s => s.id !== id).map(s => ({
      ...s, hotspots: s.hotspots.filter(p => p.targetSceneId !== id),
    })) });
  }

  async function save(status: VirtualTour['status']) {
    if (busy) return;
    if (issue && (status === 'published' || issue.field === 'title')) return focusIssue();
    setError('');
    setBusy(true);
    try {
      await saveListing({ ...tour, status }, files.current);
      router.replace('/panel');
      router.refresh();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : 'ارتباط با سرور برقرار نشد.');
    }
  }

  function inputProps(name: string) {
    return { name, 'aria-invalid': invalid === name, 'aria-describedby': invalid === name ? 'publish-issue' : undefined };
  }

  function fieldError(name: string) {
    if (invalid !== name) return null;
    return <small id="publish-issue" role="alert">{issue?.message}</small>;
  }

  function field(key: 'title' | 'neighborhood' | 'area' | 'rooms' | 'floor' | 'price' | 'agentPhone' | 'agentName', label: string, hint: string) {
    const value = tour[key];
    const numeric = typeof value === 'number';
    return <label>{label}<input {...inputProps(key)}
      maxLength={100} inputMode={numeric ? 'numeric' : key === 'agentPhone' ? 'tel' : 'text'}
      placeholder={hint} value={numeric ? (value ? numberFa(value) : '') : value}
      onChange={event => {
        let next = event.target.value;
        if (numeric || key === 'agentPhone') next = latinDigits(next).replace(/[\s,٬]/g, '');
        if (numeric && (!/^\d*$/.test(next) || !Number.isSafeInteger(Number(next)))) return;
        if ((key === 'rooms' && Number(next) > 99) || (key === 'area' && Number(next) > 100000)) return;
        setTour({ ...tour, [key]: numeric ? Number(next) : next });
      }}/>{fieldError(key)}</label>;
  }

  return <main className="wrap section narrow">
    <Link href="/panel" className="row" onClick={event => {
      if (dirty && !confirm('تغییرات ذخیره نشده است. از فرم خارج شوید؟')) event.preventDefault();
    }}><ArrowRight/>آگهی‌های من</Link>
    <h1>{initial.id ? 'ویرایش ملک' : 'ثبت ملک برای فروش'}</h1>
    <nav className="steps">{steps.map((label, i) => <button key={label} disabled={busy} aria-current={step === i ? 'step' : undefined} onClick={() => changeStep(i)}>
      {numberFa(i + 1)}. {label}
    </button>)}</nav>
    <form ref={form} onSubmit={e => { e.preventDefault(); if (step < 2) changeStep(step + 1); else save('published'); }}>
      <fieldset className="sheet" disabled={busy}>
        {step === 0 && <>
          <h2>مشخصات ملک</h2>
          <div className="fields">
            {field('title', 'عنوان آگهی', 'مثلاً آپارتمان دوخوابه با تراس')}
            {field('neighborhood', 'شهر و محله', 'مثلاً تهران، یوسف‌آباد')}
            {field('area', 'مساحت (متر مربع)', '۱۱۰')}{field('rooms', 'تعداد اتاق خواب', 'خالی بماند: بدون اتاق')}
            {field('floor', 'طبقه', 'طبقه ۲ از ۵')}
            {field('price', 'قیمت کل (تومان)', 'خالی بماند: توافقی')}
          </div>
          <small>قیمت آگهی: {priceLabel(tour.price)}</small>
          <label>توضیحات ملک<textarea value={tour.subtitle} rows={3} maxLength={2000} placeholder="نورگیری، سال ساخت، پارکینگ و امکانات…" onChange={e => setTour({ ...tour, subtitle: e.target.value })}/></label>
          <h2>راه ارتباطی</h2>
          <div className="fields">
            {field('agentName', 'نام آگهی‌دهنده', 'نام و نام خانوادگی')}
            {field('agentPhone', 'شماره موبایل', '۰۹۱۲۱۲۳۴۵۶۷')}
            <label>نقش شما<select value={tour.agentRole} onChange={e => setTour({ ...tour, agentRole: e.target.value })}>
              <option>مالک</option><option>مشاور املاک</option>
            </select></label>
          </div>
        </>}
        {step === 1 && <>
          <h2>عکس‌های ملک</h2>
          <p>عکس معمولی یا پانورامای ۳۶۰ درجه انتخاب کنید. اولین تصویر روی آگهی نمایش داده می‌شود. عکس‌های ۲ به ۱ با عرض حداقل ۸۰۰ پیکسل به صورت تور باز می‌شوند.</p>
          <label className="upload"><ImagePlus/>انتخاب تصاویر از دستگاه
            <small>JPG، PNG یا WebP · حداکثر ۱۲ فضا و ۴۰ مگابایت در هر ذخیره</small>
            <input {...inputProps('images')} type="file" multiple
              accept="image/jpeg,image/png,image/webp" onChange={e => {
              addImages(Array.from(e.target.files ?? [])); e.target.value = '';
            }}/>
          </label>
          {fieldError('images')}
          {tour.scenes.map((s, i) => <div key={s.id} className="row upload-row">
            <div className="thumb"><Image alt="" unoptimized fill className="object-cover" src={s.panoramaUrl.startsWith('blob:') ? s.panoramaUrl : `${s.panoramaUrl}?preview`}/></div>
            <label>نام فضا {numberFa(i + 1)}<input {...inputProps(`scene-${s.id}`)}
              value={s.title} maxLength={100} onChange={e => setTour({ ...tour, scenes: tour.scenes.map(item => item === s ? { ...s, title: e.target.value } : item) })}/>
              {fieldError(`scene-${s.id}`)}</label>
            {i > 0 && <button type="button" className="text-action" onClick={() => setTour({ ...tour, scenes: [s, ...tour.scenes.filter(item => item !== s)] })}>تصویر اول</button>}
            <button type="button" className="icon danger" aria-label="حذف فضا" onClick={() => removeScene(s.id)}><Trash2/></button>
          </div>)}
          <p>برای ساخت تور، پس از ذخیره پانوراماها در پنل روی «ویرایش تور» بزنید.</p>
        </>}
        {step === 2 && <>
          <h2>{tour.title || 'بدون عنوان'}</h2><p>{tour.neighborhood} · {numberFa(tour.area)} متر · {numberFa(tour.rooms)} خواب · {tour.floor}</p>
          <b>{priceLabel(tour.price)}</b><p className="description">{tour.subtitle}</p>
          <div className="strip">{tour.scenes.map(s => <div key={s.id}>
            <Image fill unoptimized className="object-cover" src={s.panoramaUrl.startsWith('blob:') ? s.panoramaUrl : `${s.panoramaUrl}?preview`} alt=""/><span>{s.title}</span>
          </div>)}</div>
          <p>پس از انتشار، نام و شماره تماس شما برای بازدیدکنندگان نمایش داده می‌شود.</p>
          <b>{tour.agentName} · {tour.agentPhone}</b>
          {issue && !error && <div className="row publish-issue">
            <p role="alert">{issue.message}</p>
            <button type="button" className="text-action" onClick={focusIssue}>تکمیل {steps[issue.step]}<ArrowLeft/></button>
          </div>}
        </>}
        {error && <p role="alert">{error}</p>}
        {busy && <p role="status">در حال ذخیره…</p>}
        <div className="row actions">
          {step > 0 && <button type="button" className="text-action" onClick={() => changeStep(step - 1)}>قبلی</button>}
          <button type="button" className="btn outline" onClick={() => save('draft')}>{initial.status === 'published' ? 'توقف انتشار و ذخیره' : 'ذخیره پیش‌نویس'}</button>
          <button type="submit" className="btn">{step === 2 ? <><Check/>{initial.status === 'published' ? 'به‌روزرسانی آگهی' : 'انتشار آگهی'}</> : <>ادامه<ArrowLeft/></>}</button>
        </div>
      </fieldset>
    </form>
  </main>;
}
