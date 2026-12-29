'use client';

import { useSyncExternalStore } from 'react';
import type { VirtualTour } from '@/types/tour';
import TourCanvas from './TourCanvas';

const emptySubscribe = () => () => {};

interface TourViewerWrapperProps {
  initialTour: VirtualTour;
}

export default function TourViewerWrapper({ initialTour }: TourViewerWrapperProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-surface-950 text-slate-100">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400" />
        <p className="mt-4 text-[13.5px] font-medium text-slate-300">
          در حال بارگذاری پلیر تور ۳۶۰ درجه...
        </p>
      </div>
    );
  }

  return <TourCanvas initialTour={initialTour} />;
}
