import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getListing, ownerId } from '@/lib/database';
import TourViewerWrapper from '@/components/tour/TourViewerWrapper';

async function Tour(props: PageProps<'/tour/[id]'>) {
  const { id } = await props.params;
  const { scene } = await props.searchParams;
  const tour = getListing(id) ?? getListing(id, await ownerId());
  if (!tour?.scenes.length) notFound();
  return <TourViewerWrapper initialTour={tour} start={typeof scene === 'string' ? scene : ''}/>;
}

export default function TourPage(props: PageProps<'/tour/[id]'>) {
  return <Suspense fallback={<p className="loading">در حال دریافت تور…</p>}><Tour {...props}/></Suspense>;
}
