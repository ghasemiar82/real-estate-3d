'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState } from 'react';
import SceneSwitcherBar from './SceneSwitcherBar';
import AgentFloatingCard from './AgentFloatingCard';
import type { VirtualTour } from '@/types/tour';

const Canvas = dynamic(() => import('./TourCanvas'), {
  ssr: false, loading: () => <p className="loading">در حال آماده‌سازی بازدید…</p>,
});

export default function TourViewerWrapper({ initialTour, start }: { initialTour: VirtualTour; start: string }) {
  return <Visit key={`${initialTour.id}-${start}`} initialTour={initialTour} start={start}/>;
}

function Visit({ initialTour, start }: { initialTour: VirtualTour; start: string }) {
  const [current, setCurrent] = useState(start);
  const scene = initialTour.scenes.find(s => s.id === current) ?? initialTour.scenes[0];
  if (scene.photo) return <main className="player">
    <Image key={scene.id} unoptimized src={scene.panoramaUrl} alt={scene.title} fill className="object-contain"/>
    <AgentFloatingCard tour={initialTour}/>
    <SceneSwitcherBar scenes={initialTour.scenes} activeSceneId={scene.id} onSelectScene={setCurrent}/>
  </main>;
  return <Canvas key={`${initialTour.id}-${scene.id}`} initialTour={initialTour} start={scene.id} onPhoto={setCurrent}/>;
}
