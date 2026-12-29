'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Viewer, events as ViewerEvents } from '@photo-sphere-viewer/core';
import { MarkersPlugin, events as MarkersEvents } from '@photo-sphere-viewer/markers-plugin';
import {
  ArrowRight,
  Check,
  Crosshair,
  Eye,
  Info,
  Navigation,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { MOCK_TOUR } from '@/data/mockTour';
import type { HotspotType, TourHotspot, VirtualTour } from '@/types/tour';
import { loadTourFromStorage, resetTourStorage, saveTourToStorage } from '@/lib/tourStorage';
import { buildMarkerConfig, toPersianDigits } from '@/lib/markers';

interface DraftCoords {
  yaw: number;
  pitch: number;
}

export default function TourEditorStudio() {
  const viewerHostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersPluginRef = useRef<MarkersPlugin | null>(null);
  const isAddingRef = useRef<boolean>(false);

  const [tour, setTour] = useState<VirtualTour>(() => loadTourFromStorage());
  const [activeSceneId, setActiveSceneId] = useState<string>(MOCK_TOUR.scenes[0].id);
  const [isAddingMode, setIsAddingMode] = useState<boolean>(false);
  const [pendingCoords, setPendingCoords] = useState<DraftCoords | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Modal form state
  const [hotspotType, setHotspotType] = useState<HotspotType>('navigation');
  const [label, setLabel] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [targetSceneId, setTargetSceneId] = useState<string>(MOCK_TOUR.scenes[1]?.id ?? '');

  const activeScene = useMemo(
    () => tour.scenes.find((s) => s.id === activeSceneId) ?? tour.scenes[0],
    [tour.scenes, activeSceneId]
  );

  const otherScenes = useMemo(
    () => tour.scenes.filter((s) => s.id !== activeScene?.id),
    [tour.scenes, activeScene?.id]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    isAddingRef.current = isAddingMode;
  }, [isAddingMode]);

  // Initialize Photo Sphere Viewer for editing.
  // Use fetch + per-mount object URL so React Strict Mode double-mount never hits
  // Three.js 0.185 FileLoader's shared aborted request cache.
  useEffect(() => {
    const host = viewerHostRef.current;
    if (!host) return;

    const initial = loadTourFromStorage();
    const initialScene = initial.scenes[0] ?? MOCK_TOUR.scenes[0];
    const abortController = new AbortController();
    let disposed = false;
    let initialObjectUrl: string | null = null;
    let viewerInstance: Viewer | null = null;

    const initViewer = async () => {
      try {
        const res = await fetch(initialScene.panoramaUrl, { signal: abortController.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        if (disposed) return;

        initialObjectUrl = URL.createObjectURL(blob);

        const viewer = new Viewer({
          container: host,
          panorama: initialObjectUrl,
          caption: initialScene.title,
          defaultZoomLvl: 40,
          minFov: 35,
          maxFov: 95,
          navbar: false,
          mousewheelCtrlKey: false,
          touchmoveTwoFingers: false,
          loadingTxt: 'در حال بارگذاری فضای ویرایش...',
          plugins: [
            [
              MarkersPlugin,
              {
                markers: initialScene.hotspots.map(buildMarkerConfig),
              },
            ],
          ],
        });

        const markersPlugin = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
        viewerInstance = viewer;
        viewerRef.current = viewer;
        markersPluginRef.current = markersPlugin ?? null;

        const handleClick = (e: ViewerEvents.ClickEvent) => {
          if (e.data.rightclick || !isAddingRef.current) return;
          setPendingCoords({
            yaw: Number(e.data.yaw.toFixed(3)),
            pitch: Number(e.data.pitch.toFixed(3)),
          });
          setLabel('');
          setDescription('');
          setHotspotType('navigation');
          setIsAddingMode(false);
        };

        const handleSelectMarker = (e: MarkersEvents.SelectMarkerEvent) => {
          const hs = e.marker.data as TourHotspot | undefined;
          if (!hs || isAddingRef.current) return;
          viewer.animate({ yaw: hs.yaw, pitch: hs.pitch, speed: '4rpm' });
        };

        viewer.addEventListener('click', handleClick);
        markersPlugin?.addEventListener('select-marker', handleSelectMarker);
      } catch (err) {
        if (disposed || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        showToast('بارگذاری تصویر پانوراما انجام نشد.');
      }
    };

    initViewer();

    return () => {
      disposed = true;
      abortController.abort();
      if (viewerInstance) {
        viewerInstance.destroy();
      }
      if (initialObjectUrl) {
        URL.revokeObjectURL(initialObjectUrl);
      }
      viewerRef.current = null;
      markersPluginRef.current = null;
    };
  }, [showToast]);

  // Sync targetSceneId whenever active scene changes
  const switchScene = async (sceneId: string) => {
    const nextScene = tour.scenes.find((s) => s.id === sceneId);
    const viewer = viewerRef.current;
    const markersPlugin = markersPluginRef.current;
    if (!nextScene || !viewer || !markersPlugin || sceneId === activeSceneId) return;

    setActiveSceneId(nextScene.id);
    setPendingCoords(null);
    setIsAddingMode(false);

    const firstOther = tour.scenes.find((s) => s.id !== nextScene.id);
    if (firstOther) {
      setTargetSceneId(firstOther.id);
    }

    markersPlugin.clearMarkers();
    await viewer.setPanorama(nextScene.panoramaUrl, {
      caption: nextScene.title,
      transition: true,
      showLoader: false,
    });
    markersPlugin.setMarkers(nextScene.hotspots.map(buildMarkerConfig));
  };

  // Keep viewer markers synced whenever tour state updates for activeScene
  useEffect(() => {
    const markersPlugin = markersPluginRef.current;
    if (!markersPlugin || !activeScene) return;
    markersPlugin.setMarkers(activeScene.hotspots.map(buildMarkerConfig));
  }, [activeScene]);

  const handleCreateHotspot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCoords || !activeScene || !label.trim()) return;

    const newHotspot: TourHotspot = {
      id: `hs-${Date.now()}`,
      type: hotspotType,
      label: label.trim(),
      yaw: pendingCoords.yaw,
      pitch: pendingCoords.pitch,
      ...(hotspotType === 'navigation'
        ? { targetSceneId: targetSceneId || otherScenes[0]?.id }
        : { description: description.trim() }),
    };

    setTour((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene) =>
        scene.id === activeScene.id
          ? { ...scene, hotspots: [...scene.hotspots, newHotspot] }
          : scene
      ),
    }));

    setPendingCoords(null);
    setHasUnsavedChanges(true);
    showToast('نقطه جدید اضافه شد؛ برای اعمال نهایی «ذخیره» را بزنید.');
  };

  const handleDeleteHotspot = (hotspotId: string) => {
    if (!activeScene) return;
    setTour((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene) =>
        scene.id === activeScene.id
          ? { ...scene, hotspots: scene.hotspots.filter((h) => h.id !== hotspotId) }
          : scene
      ),
    }));
    setHasUnsavedChanges(true);
    showToast('هات‌اسپات حذف شد.');
  };

  const handleSave = () => {
    const ok = saveTourToStorage(tour);
    if (ok) {
      setHasUnsavedChanges(false);
      showToast('تغییرات با موفقیت ذخیره شد و در تور فعال است.');
    } else {
      showToast('ذخیره‌سازی در مرورگر انجام نشد.');
    }
  };

  const handleReset = () => {
    const restored = resetTourStorage();
    setTour(restored);
    setHasUnsavedChanges(false);
    setPendingCoords(null);
    setIsAddingMode(false);
    const current = restored.scenes.find((s) => s.id === activeSceneId) ?? restored.scenes[0];
    if (current) {
      markersPluginRef.current?.setMarkers(current.hotspots.map(buildMarkerConfig));
    }
    showToast('تور به حالت پیش‌فرض بازنشانی شد.');
  };

  const focusHotspot = (hs: TourHotspot) => {
    viewerRef.current?.animate({ yaw: hs.yaw, pitch: hs.pitch, speed: '4rpm' });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-surface-950 text-slate-100">
      {/* Top Studio Toolbar */}
      <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-white/12 bg-surface-900/95 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-200 transition hover:bg-white/12"
            title="بازگشت به صفحه اصلی"
            aria-label="بازگشت به صفحه اصلی"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
          <div className="leading-tight">
            <h1 className="text-[14px] font-bold text-white">استودیو ویرایش تور ۳۶۰</h1>
            <p className="text-[11px] text-slate-400">
              {hasUnsavedChanges ? 'تغییرات ذخیره‌نشده دارید' : 'همگام با حافظه مرورگر'}
            </p>
          </div>
        </div>

        {/* Scene switcher tabs */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-surface-950/70 p-1">
          {tour.scenes.map((scene) => {
            const isActive = scene.id === activeScene?.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => switchScene(scene.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-medium transition ${
                  isActive
                    ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/45'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                {scene.title}
              </button>
            );
          })}
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddingMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition ${
              isAddingMode
                ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300/60'
                : 'border border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            {isAddingMode ? <Crosshair className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span className="hidden sm:inline">
              {isAddingMode ? 'روی عکس کلیک کنید...' : 'افزودن نقطه جدید'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="بازنشانی به پیش‌فرض"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/12 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">بازنشانی</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-[12.5px] font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Save className="h-3.5 w-3.5" />
            <span>ذخیره</span>
          </button>

          <Link
            href="/tour/demo"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-[12.5px] font-medium text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">پیش‌نمایش تور</span>
          </Link>
        </div>
      </header>

      {/* Main Editor Workspace: 360° Canvas + Right Sidebar */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Sidebar listing hotspots in current scene */}
        <aside className="z-20 flex max-h-[210px] w-full shrink-0 flex-col border-b border-white/10 bg-surface-900/92 lg:max-h-none lg:w-[310px] lg:border-b-0 lg:border-l">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h2 className="text-[13px] font-semibold text-white">نقاط این اتاق</h2>
              <p className="mt-0.5 text-[11px] text-slate-400">{activeScene?.title}</p>
            </div>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-200">
              {toPersianDigits(activeScene?.hotspots.length ?? 0)}
            </span>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {activeScene && activeScene.hotspots.length > 0 ? (
              activeScene.hotspots.map((hs) => {
                const isNav = hs.type === 'navigation';
                const targetName = tour.scenes.find((s) => s.id === hs.targetSceneId)?.title;
                return (
                  <div
                    key={hs.id}
                    className="group flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 transition hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    <button
                      type="button"
                      onClick={() => focusHotspot(hs)}
                      className="min-w-0 flex-1 text-right"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                            isNav
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {isNav ? (
                            <Navigation className="h-3.5 w-3.5" />
                          ) : (
                            <Info className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <span className="truncate text-[12.5px] font-semibold text-slate-100">
                          {hs.label}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-1 pr-8 text-[11px] text-slate-400">
                        {isNav ? `مقصد: ${targetName ?? 'نامشخص'}` : hs.description || 'بدون توضیح'}
                      </p>
                      <p className="mt-1 pr-8 text-[10px] tabular-nums text-slate-500">
                        yaw: {hs.yaw.toFixed(2)} · pitch: {hs.pitch.toFixed(2)}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteHotspot(hs.id)}
                      aria-label={`حذف ${hs.label}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 px-4 py-8 text-center">
                <p className="text-[12.5px] text-slate-300">هنوز نقطه‌ای در این اتاق ثبت نشده.</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  روی «افزودن نقطه جدید» بزنید و جای دلخواه روی تصویر را کلیک کنید.
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* Interactive 360° Editing Canvas */}
        <div
          className={`relative min-h-0 flex-1 bg-surface-950 ${
            isAddingMode ? 'cursor-crosshair' : 'cursor-grab'
          }`}
        >
          <div ref={viewerHostRef} className="h-full w-full" />

          {isAddingMode && (
            <div className="pointer-events-none absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300/50 bg-slate-950/88 px-4 py-2 text-[12.5px] font-medium text-amber-200 shadow-lg backdrop-blur-md">
              <Crosshair className="h-4 w-4 animate-pulse" />
              <span>نقطه موردنظر روی تصویر ۳۶۰ را کلیک کنید</span>
            </div>
          )}

          {toast && (
            <div className="pointer-events-none absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-400/40 bg-slate-950/92 px-4 py-2 text-[12.5px] font-medium text-emerald-200 shadow-xl backdrop-blur-md">
              <Check className="h-4 w-4" />
              <span>{toast}</span>
            </div>
          )}
        </div>
      </div>

      {/* Add Hotspot Modal */}
      {pendingCoords && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateHotspot}
            className="glass-panel-strong w-full max-w-[420px] rounded-2xl p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-bold text-white">افزودن نقطه تعاملی جدید</h3>
                <p className="mt-1 text-[11px] tabular-nums text-slate-400">
                  مختصات ثبت‌شده — yaw: {pendingCoords.yaw} · pitch: {pendingCoords.pitch}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingCoords(null)}
                aria-label="بستن"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Type toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHotspotType('navigation')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[12.5px] font-semibold transition ${
                    hotspotType === 'navigation'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Navigation className="h-4 w-4" />
                  <span>انتقال بین اتاق‌ها</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHotspotType('info')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[12.5px] font-semibold transition ${
                    hotspotType === 'info'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Info className="h-4 w-4" />
                  <span>نکته اطلاعاتی</span>
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-slate-300">
                  عنوان نقطه
                </label>
                <input
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={
                    hotspotType === 'navigation'
                      ? 'مثلاً: ورود به تراس یا اتاق خواب'
                      : 'مثلاً: پنجره دوجداره جنوبی'
                  }
                  className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {hotspotType === 'navigation' ? (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-slate-300">
                    اتاق مقصد
                  </label>
                  <select
                    value={targetSceneId}
                    onChange={(e) => setTargetSceneId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-[13px] text-white focus:border-sky-400 focus:outline-none"
                  >
                    {otherScenes.map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-slate-300">
                    توضیحات
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="جزئیات متریال، نورگیری یا ابعاد را بنویسید..."
                    className="w-full resize-none rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingCoords(null)}
                className="rounded-xl border border-white/12 px-4 py-2 text-[12.5px] font-medium text-slate-300 transition hover:bg-white/10"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-500 px-5 py-2 text-[12.5px] font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                ثبت نقطه
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
