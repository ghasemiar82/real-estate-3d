'use client';

import { useState } from 'react';
import { Map, X } from 'lucide-react';
import type { TourScene } from '@/types/tour';

interface FloorPlanWidgetProps {
  scenes: TourScene[];
  activeSceneId: string;
  yawRadians: number;
  onSelectScene: (sceneId: string) => void;
}

export default function FloorPlanWidget({
  scenes,
  activeSceneId,
  yawRadians,
  onSelectScene,
}: FloorPlanWidgetProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const radarDeg = (yawRadians * 180) / Math.PI + (activeScene?.northOffset ?? 0);

  const planSvg = (
    <svg
      viewBox="0 0 100 84"
      className="h-full w-full"
      aria-label="پلان دوبعدی واحد"
    >
      <defs>
        <radialGradient id="radar-cone-grad" cx="0%" cy="50%" r="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
          <stop offset="70%" stopColor="#0ea5e9" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
        <clipPath id="floor-clip">
          <rect x="8" y="14" width="84" height="58" rx="2" />
        </clipPath>
      </defs>

      {/* Subtle blueprint grid */}
      <g opacity="0.16" stroke="#94a3b8" strokeWidth="0.25">
        <line x1="25" y1="0" x2="25" y2="84" />
        <line x1="50" y1="0" x2="50" y2="84" />
        <line x1="75" y1="0" x2="75" y2="84" />
        <line x1="0" y1="28" x2="100" y2="28" />
        <line x1="0" y1="56" x2="100" y2="56" />
      </g>

      {/* Balcony terrace strip along top */}
      <rect
        x="10"
        y="6"
        width="80"
        height="8"
        fill="rgba(56, 189, 248, 0.08)"
        stroke="rgba(148, 163, 184, 0.45)"
        strokeWidth="0.6"
        strokeDasharray="2 1.5"
      />
      <text
        x="50"
        y="11.2"
        textAnchor="middle"
        fill="rgba(186, 230, 253, 0.72)"
        fontSize="3.4"
        fontWeight="500"
      >
        تراس و چشم‌انداز دریا
      </text>

      {/* Living room floor */}
      <rect x="8" y="14" width="44" height="58" fill="rgba(30, 41, 59, 0.72)" />
      {/* Master bedroom floor */}
      <rect x="52" y="14" width="40" height="58" fill="rgba(15, 23, 42, 0.78)" />

      {/* Architectural furniture outlines */}
      <g fill="rgba(148, 163, 184, 0.14)" stroke="rgba(148, 163, 184, 0.35)" strokeWidth="0.45">
        {/* Dining table */}
        <rect x="14" y="22" width="16" height="9" rx="1" />
        {/* Sofa silhouette */}
        <rect x="12" y="54" width="22" height="7" rx="1" />
        {/* Master bed */}
        <rect x="66" y="19" width="20" height="16" rx="1.2" />
        {/* Side lounge chaise */}
        <rect x="58" y="55" width="13" height="6" rx="1" />
      </g>

      {/* Outer walls & interior divider with doorway gap */}
      <g fill="none" stroke="rgba(226, 232, 240, 0.85)" strokeWidth="1.5" strokeLinecap="square">
        <path d="M8 14 H92 V72 H8 Z" />
        {/* Divider wall between rooms with doorway */}
        <line x1="52" y1="14" x2="52" y2="39" />
        <line x1="52" y1="53" x2="52" y2="72" />
      </g>

      {/* Door swing arc */}
      <path
        d="M52 39 A14 14 0 0 1 62 49"
        fill="none"
        stroke="rgba(148, 163, 184, 0.55)"
        strokeWidth="0.55"
        strokeDasharray="1.4 1.2"
      />

      {/* Sliding glass windows along north/balcony wall */}
      <line x1="16" y1="14" x2="44" y2="14" stroke="#38bdf8" strokeWidth="2.1" opacity="0.85" />
      <line x1="60" y1="14" x2="84" y2="14" stroke="#38bdf8" strokeWidth="2.1" opacity="0.85" />

      {/* Room labels */}
      <text x="30" y="68" textAnchor="middle" fill="rgba(226, 232, 240, 0.68)" fontSize="4" fontWeight="600">
        پذیرایی
      </text>
      <text x="72" y="68" textAnchor="middle" fill="rgba(226, 232, 240, 0.68)" fontSize="4" fontWeight="600">
        خواب مستر
      </text>

      {/* Live rotating radar cone for active scene */}
      {activeScene && (
        <g
          clipPath="url(#floor-clip)"
          transform={`translate(${activeScene.floorPlanPos.x} ${Math.min(activeScene.floorPlanPos.y, 64) * 0.84}) rotate(${radarDeg})`}
          className="pointer-events-none"
        >
          <path d="M0 0 L28 -14 A31 31 0 0 1 28 14 Z" fill="url(#radar-cone-grad)" />
          <line x1="0" y1="0" x2="22" y2="0" stroke="#7dd3fc" strokeWidth="0.45" opacity="0.65" />
        </g>
      )}

      {/* Clickable scene pins */}
      {scenes.map((scene) => {
        const isActive = scene.id === activeSceneId;
        const cx = scene.floorPlanPos.x;
        const cy = Math.min(scene.floorPlanPos.y, 64) * 0.84;
        return (
          <g
            key={scene.id}
            onClick={() => onSelectScene(scene.id)}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`رفتن به ${scene.title}`}
          >
            {isActive && (
              <circle
                cx={cx}
                cy={cy}
                r="6.2"
                fill="rgba(56, 189, 248, 0.25)"
                stroke="#38bdf8"
                strokeWidth="0.6"
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={isActive ? '3.4' : '2.8'}
              fill={isActive ? '#38bdf8' : '#e2e8f0'}
              stroke="#090e16"
              strokeWidth="0.9"
            />
          </g>
        );
      })}
    </svg>
  );

  return (
    <>
      {/* Desktop docked floorplan widget (bottom-right) */}
      <div className="glass-panel pointer-events-auto fixed right-5 bottom-5 z-30 hidden w-[238px] overflow-hidden rounded-2xl p-3 md:block">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-100">
            <Map className="h-3.5 w-3.5 text-sky-400" />
            <span>پلان و جهت دید</span>
          </div>
          <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">
            زنده
          </span>
        </div>

        <div className="aspect-[100/84] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/65 p-1">
          {planSvg}
        </div>

        <p className="mt-2 truncate px-0.5 text-center text-[11px] text-slate-300">
          {activeScene?.title}
        </p>
      </div>

      {/* Mobile collapsible button + drawer */}
      <div className="pointer-events-auto fixed right-4 bottom-24 z-30 md:hidden">
        {!mobileOpen ? (
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="باز کردن پلان دوبعدی"
            className="glass-panel flex h-11 w-11 items-center justify-center rounded-full text-sky-300 transition hover:text-white"
          >
            <Map className="h-5 w-5" />
          </button>
        ) : (
          <div className="glass-panel-strong w-[210px] rounded-2xl p-2.5">
            <div className="mb-2 flex items-center justify-between px-0.5">
              <span className="text-[11.5px] font-semibold text-white">پلان دوبعدی</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="بستن پلان"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="aspect-[100/84] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/70 p-1">
              {planSvg}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
