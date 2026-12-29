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
    <div className="glass-panel pointer-events-auto fixed bottom-5 left-4 z-30 flex max-w-[calc(100vw-2rem)] items-center gap-1 overflow-x-auto rounded-2xl p-1.5 md:left-5 md:max-w-[calc(100vw-290px)] lg:left-1/2 lg:-translate-x-1/2 lg:max-w-[calc(100vw-540px)]">
      {scenes.map((scene) => {
        const isActive = scene.id === activeSceneId;
        return (
          <button
            key={scene.id}
            type="button"
            onClick={() => onSelectScene(scene.id)}
            className={`group flex shrink-0 items-center gap-2 rounded-xl px-2 py-1.5 text-right transition-all ${
              isActive
                ? 'bg-sky-500/22 text-white ring-1 ring-sky-400/60'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            <div className="relative h-7.5 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900">
              <Image
                src={scene.panoramaUrl}
                alt={scene.title}
                fill
                sizes="44px"
                className={`object-cover transition-transform duration-300 ${
                  isActive ? 'scale-105' : 'opacity-80 group-hover:opacity-100'
                }`}
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="whitespace-nowrap text-[11.5px] font-semibold">{scene.title}</span>
              <span className="mt-0.5 hidden text-[10px] text-slate-300/80 xl:block">
                {isActive ? 'نمای فعال' : 'مشاهده فضا'}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
