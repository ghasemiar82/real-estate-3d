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

  const mapY = (percentY: number) => 14 + (Math.max(0, Math.min(100, percentY)) / 100) * 62;

  const planSvg = (
    <svg
      viewBox="0 0 100 86"
      className="h-full w-full"
      aria-label="پلان دوبعدی واحد"
    >
      <defs>
        <radialGradient id="radar-cone-grad" cx="0%" cy="50%" r="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.68" />
          <stop offset="70%" stopColor="#0ea5e9" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
        <clipPath id="floor-clip">
          <rect x="8" y="14" width="84" height="62" rx="2" />
        </clipPath>
      </defs>

      {/* Subtle blueprint grid */}
      <g opacity="0.14" stroke="#94a3b8" strokeWidth="0.25">
        <line x1="25" y1="0" x2="25" y2="86" />
        <line x1="50" y1="0" x2="50" y2="86" />
        <line x1="75" y1="0" x2="75" y2="86" />
        <line x1="0" y1="30" x2="100" y2="30" />
        <line x1="0" y1="60" x2="100" y2="60" />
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

      {/* 4 room zones */}
      {/* Living room (top-left) */}
      <rect x="8" y="14" width="42" height="36" fill="rgba(30, 41, 59, 0.72)" />
      {/* Kitchen (bottom-left) */}
      <rect x="8" y="50" width="42" height="26" fill="rgba(22, 33, 49, 0.78)" />
      {/* Master bedroom (top-right) */}
      <rect x="50" y="14" width="42" height="36" fill="rgba(15, 23, 42, 0.8)" />
      {/* Modern bathroom (bottom-right) */}
      <rect x="50" y="50" width="42" height="26" fill="rgba(20, 34, 48, 0.82)" />

      {/* Architectural furniture outlines */}
      <g fill="rgba(148, 163, 184, 0.14)" stroke="rgba(148, 163, 184, 0.34)" strokeWidth="0.45">
        {/* Dining table */}
        <rect x="13" y="19" width="15" height="8" rx="1" />
        {/* Kitchen counter */}
        <rect x="10" y="67" width="24" height="7" rx="0.8" />
        {/* Master bed */}
        <rect x="68" y="18" width="19" height="14" rx="1.2" />
        {/* Bathtub */}
        <rect x="74" y="64" width="14" height="8" rx="2" />
      </g>

      {/* Outer walls & interior dividers with doorway gaps */}
      <g fill="none" stroke="rgba(226, 232, 240, 0.86)" strokeWidth="1.4" strokeLinecap="square">
        <path d="M8 14 H92 V76 H8 Z" />
        {/* Vertical divider between left & right wings (door between living & master) */}
        <line x1="50" y1="14" x2="50" y2="27" />
        <line x1="50" y1="39" x2="50" y2="76" />
        {/* Horizontal divider between living & kitchen (open pass-through) */}
        <line x1="8" y1="50" x2="21" y2="50" />
        <line x1="35" y1="50" x2="50" y2="50" />
        {/* Horizontal divider between master & bathroom (doorway) */}
        <line x1="50" y1="50" x2="65" y2="50" />
        <line x1="78" y1="50" x2="92" y2="50" />
      </g>

      {/* Sliding glass windows along north/balcony wall */}
      <line x1="15" y1="14" x2="43" y2="14" stroke="#38bdf8" strokeWidth="2.1" opacity="0.85" />
      <line x1="58" y1="14" x2="84" y2="14" stroke="#38bdf8" strokeWidth="2.1" opacity="0.85" />

      {/* Room labels */}
      <text x="29" y="34" textAnchor="middle" fill="rgba(226, 232, 240, 0.65)" fontSize="3.6" fontWeight="600">
        پذیرایی
      </text>
      <text x="29" y="61" textAnchor="middle" fill="rgba(226, 232, 240, 0.65)" fontSize="3.6" fontWeight="600">
        آشپزخانه
      </text>
      <text x="72" y="34" textAnchor="middle" fill="rgba(226, 232, 240, 0.65)" fontSize="3.6" fontWeight="600">
        خواب مستر
      </text>
      <text x="64" y="61" textAnchor="middle" fill="rgba(226, 232, 240, 0.65)" fontSize="3.4" fontWeight="600">
        حمام مدرن
      </text>

      {/* Live rotating radar cone for active scene */}
      {activeScene && (
        <g
          clipPath="url(#floor-clip)"
          transform={`translate(${activeScene.floorPlanPos.x} ${mapY(activeScene.floorPlanPos.y)}) rotate(${radarDeg})`}
          className="pointer-events-none"
        >
          <path d="M0 0 L26 -13 A29 29 0 0 1 26 13 Z" fill="url(#radar-cone-grad)" />
          <line x1="0" y1="0" x2="21" y2="0" stroke="#7dd3fc" strokeWidth="0.45" opacity="0.7" />
        </g>
      )}

      {/* Clickable scene pins */}
      {scenes.map((scene) => {
        const isActive = scene.id === activeSceneId;
        const cx = scene.floorPlanPos.x;
        const cy = mapY(scene.floorPlanPos.y);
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
                r="5.6"
                fill="rgba(56, 189, 248, 0.25)"
                stroke="#38bdf8"
                strokeWidth="0.55"
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={isActive ? '3.1' : '2.6'}
              fill={isActive ? '#38bdf8' : '#e2e8f0'}
              stroke="#090e16"
              strokeWidth="0.85"
            />
          </g>
        );
      })}
    </svg>
  );

  return (
    <>
      {/* Desktop docked floorplan widget (bottom-right) */}
      <div className="glass-panel pointer-events-auto fixed right-5 bottom-5 z-30 hidden w-[242px] overflow-hidden rounded-2xl p-3 md:block">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-100">
            <Map className="h-3.5 w-3.5 text-sky-400" />
            <span>پلان و جهت دید</span>
          </div>
          <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">
            زنده
          </span>
        </div>

        <div className="aspect-[100/86] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/65 p-1">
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
          <div className="glass-panel-strong w-[215px] rounded-2xl p-2.5">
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
            <div className="aspect-[100/86] w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/70 p-1">
              {planSvg}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
