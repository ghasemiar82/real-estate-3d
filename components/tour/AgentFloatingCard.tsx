'use client';

import Link from 'next/link';
import { ArrowRight, MapPin, Phone, SlidersHorizontal } from 'lucide-react';
import type { VirtualTour } from '@/types/tour';

interface AgentFloatingCardProps {
  tour: VirtualTour;
}

export default function AgentFloatingCard({ tour }: AgentFloatingCardProps) {
  return (
    <div className="glass-panel pointer-events-auto fixed right-4 top-4 z-30 w-[calc(100vw-2rem)] max-w-[292px] rounded-2xl p-3.5 sm:right-5 sm:top-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-[14.5px] font-bold text-white">{tour.title}</h1>
          <p className="mt-1 flex items-center gap-1 text-[11.5px] text-slate-300">
            <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
            <span className="truncate">{tour.neighborhood}</span>
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
          ۳۶۰°
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11.5px]">
        <div className="min-w-0">
          <span className="block truncate font-semibold text-slate-100">{tour.agentName}</span>
          <span className="block truncate text-[10.5px] text-slate-400">{tour.priceText}</span>
        </div>
        <a
          href={`tel:${tour.agentPhone}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-[11.5px] font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          <Phone className="h-3.5 w-3.5" />
          <span>تماس</span>
        </a>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2.5">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/6 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-200 transition hover:bg-white/12 hover:text-white"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>صفحه اصلی</span>
        </Link>
        <Link
          href="/editor"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/12 px-2.5 py-1.5 text-[11.5px] font-medium text-sky-200 transition hover:bg-sky-500/22 hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>ادیتور تور</span>
        </Link>
      </div>
    </div>
  );
}
