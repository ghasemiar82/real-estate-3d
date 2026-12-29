'use client';

import Image from 'next/image';
import type { TourScene } from '@/types/tour';

interface SceneSwitcherBarProps {
  scenes: TourScene[];
  activeSceneId: string;
  onSelectScene: (sceneId: string) => void;
}

export default function SceneSwitcherBar({
  scenes,
  activeSceneId,
  onSelectScene,
}: SceneSwitcherBarProps) {
  return (
    <div className="pointer-events-auto fixed bottom-5 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-2xl p-1.5 glass-panel">
      {scenes.map((scene) => {
        const isActive = scene.id === activeSceneId;
        return (
          <button
            key={scene.id}
            type="button"
            onClick={() => onSelectScene(scene.id)}
            className={`group flex shrink-0 items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-right transition-all ${
              isActive
                ? 'bg-sky-500/22 text-white ring-1 ring-sky-400/60'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            <div className="relative h-8 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900">
              <Image
                src={scene.panoramaUrl}
                alt={scene.title}
                fill
                sizes="48px"
                className={`object-cover transition-transform duration-300 ${
                  isActive ? 'scale-105' : 'opacity-80 group-hover:opacity-100'
                }`}
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[12px] font-semibold whitespace-nowrap">{scene.title}</span>
              <span className="mt-0.5 hidden text-[10px] text-slate-300/80 sm:block">
                {isActive ? 'نمای فعال' : 'مشاهده فضا'}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
