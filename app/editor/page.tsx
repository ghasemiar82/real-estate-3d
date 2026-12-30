import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getListing, ownerId } from '@/lib/database';
import TourEditorWrapper from '@/components/editor/TourEditorWrapper';

export const metadata = { title: 'ویرایش تور مجازی' };

async function Studio({ searchParams }: PageProps<'/editor'>) {
  const { id = 'demo' } = await searchParams;
  if (typeof id !== 'string') notFound();
  const tour = id === 'demo' ? getListing(id) : getListing(id, await ownerId());
  if (!tour?.scenes.some(s => !s.photo)) notFound();
  return <TourEditorWrapper initialTour={tour}/>;
}

export default function EditorPage(props: PageProps<'/editor'>) {
  return <Suspense fallback={<p className="loading">در حال دریافت فضاها…</p>}><Studio {...props}/></Suspense>;
}
