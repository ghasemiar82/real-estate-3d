import { useEffect, useRef } from 'react';
import type { TourScene } from '@/types/tour';
import SceneImage from '../SceneImage';

interface Props {
  scenes: TourScene[];
  activeSceneId: string;
  onSelectScene: (id: string) => void;
}

export default function SceneSwitcherBar({ scenes, activeSceneId, onSelectScene }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    strip.current?.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeSceneId]);
  return <div className="rooms" ref={strip}>{scenes.map(scene => <button key={scene.id} aria-current={scene.id === activeSceneId} onClick={() => onSelectScene(scene.id)}>
    <SceneImage scene={scene}/><span>{scene.title}</span>
  </button>)}</div>;
}
