'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BedDouble, MapPin, Scan, Search, View } from 'lucide-react';
import { MOCK_TOUR } from '@/data/mockTour';
import { hasTour, latinDigits, numberFa } from '@/lib/listings';
import type { VirtualTour } from '@/types/tour';
import { BookmarkButton, useBookmarks } from './PropertyActions';
import SceneImage from './SceneImage';

function normalize(value: string) {
  return latinDigits(value).trim().replaceAll('ي', 'ی').replaceAll('ك', 'ک').replace(/[\s‌]/g, '').toLowerCase();
}

export default function Catalog({ tours, saved }: { tours: VirtualTour[]; saved: boolean }) {
  const bookmarks = useBookmarks();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ rooms: '', area: '', budget: '', sort: '' });
  const homes = saved ? tours.filter(t => bookmarks.includes(t.id)) : tours;
  const results = homes.filter(t =>
    normalize(`${t.neighborhood} ${t.title}`).includes(normalize(query)) &&
    (!filters.rooms || t.rooms >= Number(filters.rooms)) && t.area >= Number(filters.area) &&
    (!filters.budget || (t.price > 0 && t.price <= Number(filters.budget) * 1e9))
  );
  if (filters.sort === 'price') results.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
  if (filters.sort === 'area') results.sort((a, b) => b.area - a.area);
  const featured = homes.find(hasTour) ?? MOCK_TOUR;
  const featureScene = featured.scenes.find(scene => !scene.photo)!;
  const search = <form className="search" role="search" onSubmit={event => {
    event.preventDefault();
    document.getElementById('homes')?.scrollIntoView();
  }}>
    <MapPin/><input aria-label="جستجوی خانه" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="نام شهر، محله یا ملک"/>
    <button className="btn"><Search/>جستجو</button>
  </form>;

  return <main className="wrap">
    {!saved && <section className="hero">
      <div className="intro">
        <p className="eyebrow">بازدید مجازی املاک</p>
        <h1>قبل از بازدید،<br/>در خانه <em>قدم بزنید.</em></h1>
        <p>از نشیمن تا تراس را در تور ۳۶۰ درجه ببینید و برای بازدید حضوری با آگهی‌دهنده هماهنگ کنید.</p>
        {search}
      </div>
      <Link href={`/tour/${featured.id}?scene=${featureScene.id}`} className="hero-image">
        <SceneImage scene={featureScene} priority/>
        <span className="viewfinder"><View/>۳۶۰°</span>
        <div className="hero-caption"><div><small>{featured.id === 'demo' && 'نمونه · '}{featured.neighborhood}</small><strong>{featured.title}</strong></div>
          <span>ورود به تور <ArrowLeft/></span></div>
      </Link>
    </section>}
    <section id="homes" className="collection">
      <div className="row spread"><h2>{saved ? 'خانه‌های ذخیره‌شده' : 'خانه‌های فروشی'} <small aria-live="polite">{numberFa(results.length)} ملک</small></h2>
        <select aria-label="ترتیب نمایش" value={filters.sort} onChange={e => setFilters({ ...filters, sort: e.target.value })}>
          <option value="">جدیدترین</option><option value="price">ارزان‌ترین</option><option value="area">بیشترین متراژ</option>
        </select>
      </div>
      {saved && search}
      <div className="filters">
        {([['rooms','تعداد اتاق',[1,2,3,4],'خواب'],['area','متراژ',[60,90,120,150,200],'متر'],['budget','قیمت',[2,5,10,15,20,30,50],'میلیارد']] as const).map(([key,label,values,unit]) =>
          <select key={key} aria-label={label} value={filters[key]} onChange={e => setFilters({ ...filters, [key]: e.target.value })}>
            <option value="">{label}</option>{values.map(value => <option key={value} value={value}>{key === 'budget' ? 'تا' : 'حداقل'} {numberFa(value)} {unit}</option>)}
          </select>)}
        {(query || filters.area || filters.rooms || filters.budget) && <button className="text-action" onClick={() => {
          setQuery(''); setFilters({ ...filters, area: '', rooms: '', budget: '' });
        }}>پاک کردن فیلترها</button>}
      </div>
      {!results.length && <div className="empty"><h3>{saved && !homes.length ? 'هنوز خانه‌ای ذخیره نکرده‌اید.' : 'ملکی با این مشخصات پیدا نشد.'}</h3>
        {saved && <Link href="/#homes" className="btn">مشاهده خانه‌ها</Link>}
      </div>}
      <div className="catalog">
        {results.map(tour => <article key={tour.id} className="property">
          <Link href={`/property/${tour.id}`}>
            <div className="cover"><SceneImage scene={tour.scenes[0]}/><span><View/>{numberFa(tour.scenes.length)} {hasTour(tour) ? 'فضا' : 'عکس'}</span></div>
            <small><MapPin/>{tour.neighborhood}</small><h3>{tour.title}</h3>
            <div className="row specs"><Scan/>{numberFa(tour.area)} متر <BedDouble/>{numberFa(tour.rooms)} خواب</div>
            <strong>{tour.priceText}</strong>
          </Link>
          <BookmarkButton id={tour.id}/>
          <Link className="text-action" href={`/tour/${tour.id}?scene=${tour.scenes.find(s => !s.photo)?.id ?? tour.scenes[0].id}`}>{hasTour(tour) ? 'بازدید ۳۶۰°' : 'مشاهده عکس‌ها'} <ArrowLeft/></Link>
          {results.length === 1 && tour.scenes.length > 1 && <div className="room-links">
            <h3>بازدید از فضاها</h3>
            <div className="strip">{tour.scenes.slice(0,4).map(s => <Link href={`/tour/${tour.id}?scene=${s.id}`} key={s.id}>
              <SceneImage scene={s}/><span>{s.title}</span>
            </Link>)}</div>
          </div>}
        </article>)}
      </div>
    </section>
  </main>;
}
