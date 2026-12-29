import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEMO_TOUR_ID, MOCK_TOUR } from '@/data/mockTour';
import TourViewerWrapper from '@/components/tour/TourViewerWrapper';

export function generateStaticParams() {
  return [{ id: DEMO_TOUR_ID }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (id !== DEMO_TOUR_ID) {
    return { title: 'تور یافت نشد' };
  }
  return {
    title: `بازدید ۳۶۰° | ${MOCK_TOUR.title}`,
    description: MOCK_TOUR.subtitle,
  };
}

async function TourContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (id !== DEMO_TOUR_ID) {
    notFound();
  }

  return <TourViewerWrapper initialTour={MOCK_TOUR} />;
}

function TourFallback() {
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-surface-950 text-slate-100">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400" />
      <p className="mt-4 text-[13.5px] font-medium text-slate-300">
        در حال بارگذاری تور ۳۶۰ درجه...
      </p>
    </div>
  );
}

export default function TourPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="h-screen w-screen overflow-hidden bg-surface-950">
      <Suspense fallback={<TourFallback />}>
        <TourContent params={params} />
      </Suspense>
    </main>
  );
}
