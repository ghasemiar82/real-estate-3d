import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, Phone, View } from 'lucide-react';
import { getListing } from '@/lib/database';
import { hasTour, latinDigits, numberFa } from '@/lib/listings';
import SiteHeader from '@/components/SiteHeader';
import SceneImage from '@/components/SceneImage';
import { BookmarkButton, ShareButton } from '@/components/PropertyActions';

async function Details({ params }: PageProps<'/property/[id]'>) {
  const { id } = await params;
  const home = getListing(id);
  if (!home) notFound();
  return <main className="wrap section">
    <div className="row spread"><Link href="/#homes" className="row"><ArrowRight/>خانه‌ها</Link>
      <div className="row"><BookmarkButton id={id}/><ShareButton/></div>
    </div>
    <div className="details">
      <div>
        <Link href={`/tour/${id}?scene=${home.scenes.find(s => !s.photo)?.id ?? home.scenes[0].id}`} className="detail-photo">
          <SceneImage scene={home.scenes[0]} priority/><span className="btn"><View/>{hasTour(home) ? 'شروع بازدید ۳۶۰ درجه' : 'نمایش گالری'}</span>
        </Link>
        <div className="strip">{home.scenes.map(scene => <Link key={scene.id} href={`/tour/${id}?scene=${scene.id}`}>
          <SceneImage scene={scene}/><span>{scene.title}</span>
        </Link>)}</div>
      </div>
      <div className="summary">
        <p className="row"><MapPin/>{home.neighborhood}</p><h1>{home.title}</h1>
        <strong>{home.priceText}</strong>
        <dl>{[['مساحت', `${numberFa(home.area)} متر`],['اتاق خواب',numberFa(home.rooms)],['طبقه',home.floor || 'نامشخص']].map(([k,v]) =>
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="description">{home.subtitle}</p>
        <div className="row spread"><div><b>{home.agentName}</b><small>{home.agentRole}</small></div>
          {id === 'demo' ? <small>آگهی نمونه · بدون تماس</small> : <a className="btn" href={`tel:${latinDigits(home.agentPhone)}`}><Phone/><bdi>{home.agentPhone}</bdi></a>}
        </div>
      </div>
    </div>
  </main>;
}

export default function PropertyPage(props: PageProps<'/property/[id]'>) {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت مشخصات…</p>}><Details {...props}/></Suspense></>;
}
