'use client';

import { useSyncExternalStore } from 'react';
import TourEditorStudio from './TourEditorStudio';

const emptySubscribe = () => () => {};

export default function TourEditorWrapper() {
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
          در حال آماده‌سازی استودیو ویرایش تور...
        </p>
      </div>
    );
  }

  return <TourEditorStudio />;
}
