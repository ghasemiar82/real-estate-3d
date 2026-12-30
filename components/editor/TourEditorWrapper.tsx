'use client';

import dynamic from 'next/dynamic';
import type { VirtualTour } from '@/types/tour';

const Studio = dynamic(() => import('./TourEditorStudio'), {
  ssr: false, loading: () => <p className="loading">در حال آماده‌سازی ویرایشگر…</p>,
});

export default function TourEditorWrapper({ initialTour }: { initialTour: VirtualTour }) {
  return <Studio key={initialTour.id} initialTour={initialTour}/>;
}
