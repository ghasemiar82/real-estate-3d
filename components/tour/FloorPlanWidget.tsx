import { useState } from 'react';
import { Map, X } from 'lucide-react';
import type { TourScene } from '@/types/tour';

interface Props {
  scenes: TourScene[];
  activeSceneId: string;
  yawRadians: number;
  onSelectScene: (id: string) => void;
}

export default function FloorPlanWidget({ scenes, activeSceneId, yawRadians, onSelectScene }: Props) {
  const [open, setOpen] = useState(false);
  const demo = scenes.some(scene => scene.id === 'living-room');
  const current = scenes.find(s => s.id === activeSceneId)!;
  const rotation = yawRadians * 180 / Math.PI + current.northOffset;
  return <div className="plan">
    {open && <div className="map-panel">
      <div className="map-grid">
        {demo && <svg viewBox="0 0 100 80" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M3 16H97V77H3ZM3 59H20M36 59H63M79 59H97M50 16V34M50 48V77"/>
          <path d="M6 16V4H94V16" strokeDasharray="2 1"/>
          <path d="M12 16H40M60 16H88" stroke="var(--clay)" strokeWidth="2"/>
          <text x="50" y="12" fontSize="5" textAnchor="middle" fill="currentColor" stroke="none">تراس</text>
        </svg>}
        {scenes.map((s, i) => <button key={s.id} title={s.title} aria-label={s.title} aria-current={activeSceneId === s.id}
          style={{ left: `${s.floorPlanPos.x}%`, top: `${demo ? 14 + s.floorPlanPos.y * 0.62 : s.floorPlanPos.y}%` }} onClick={() => onSelectScene(s.id)}>
          {activeSceneId === s.id && <i style={{ transform: `rotate(${rotation}deg)` }}/>}
          {demo ? s.title.split(' ')[0] : (i + 1).toLocaleString('fa-IR')}
        </button>)}
      </div>
      <small>{current.title}</small>
    </div>}
    <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Map/>}{demo ? 'پلان خانه' : 'نقشه فضاها'}</button>
  </div>;
}
