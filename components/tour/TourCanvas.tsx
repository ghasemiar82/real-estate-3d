'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Viewer, events as ViewerEvents } from '@photo-sphere-viewer/core';
import { MarkersPlugin, events as MarkersEvents } from '@photo-sphere-viewer/markers-plugin';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import {
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { TourHotspot, TourScene, VirtualTour } from '@/types/tour';
import { loadTourFromStorage } from '@/lib/tourStorage';
import { buildMarkerConfig } from '@/lib/markers';
import AgentFloatingCard from './AgentFloatingCard';
import FloorPlanWidget from './FloorPlanWidget';
import SceneSwitcherBar from './SceneSwitcherBar';

interface TourCanvasProps {
  initialTour: VirtualTour;
}

export default function TourCanvas({ initialTour }: TourCanvasProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewerHostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersPluginRef = useRef<MarkersPlugin | null>(null);
  const autorotateRef = useRef<AutorotatePlugin | null>(null);
  const [tour] = useState<VirtualTour>(() => loadTourFromStorage());
  const [activeSceneId, setActiveSceneId] = useState<string>(
    () => tour.scenes[0]?.id ?? initialTour.scenes[0]?.id ?? ''
  );
  const scenesRef = useRef<TourScene[]>(tour.scenes);
  const activeSceneIdRef = useRef<string>(activeSceneId);
  const [yaw, setYaw] = useState<number>(0);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [activeInfoHotspot, setActiveInfoHotspot] = useState<TourHotspot | null>(null);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [viewerError, setViewerError] = useState<string | null>(null);

  // Keep refs synced with latest tour state
  useEffect(() => {
    scenesRef.current = tour.scenes;
    activeSceneIdRef.current = activeSceneId;
  }, [tour.scenes, activeSceneId]);

  const navigateToScene = useCallback(async (sceneId: string) => {
    const targetScene = scenesRef.current.find((s) => s.id === sceneId);
    const viewer = viewerRef.current;
    const markersPlugin = markersPluginRef.current;
    if (!targetScene || !viewer || !markersPlugin) return;
    if (sceneId === activeSceneIdRef.current) return;

    setActiveInfoHotspot(null);
    setIsTransitioning(true);
    activeSceneIdRef.current = targetScene.id;
    setActiveSceneId(targetScene.id);

    try {
      markersPlugin.clearMarkers();
      await viewer.setPanorama(targetScene.panoramaUrl, {
        caption: targetScene.title,
        transition: true,
        showLoader: false,
      });
      markersPlugin.setMarkers(targetScene.hotspots.map(buildMarkerConfig));
    } finally {
      setIsTransitioning(false);
    }
  }, []);

  // Initialize Photo Sphere Viewer once with strict cleanup for React Strict Mode.
  // We load the panorama via fetch + per-mount object URL to avoid a known
  // Three.js 0.185 FileLoader bug where Strict Mode abort poisons the shared URL map.
  useEffect(() => {
    const host = viewerHostRef.current;
    if (!host) return;

    const firstScene = scenesRef.current[0];
    if (!firstScene) return;

    const abortController = new AbortController();
    let disposed = false;
    let initialObjectUrl: string | null = null;
    let viewerInstance: Viewer | null = null;

    const initViewer = async () => {
      try {
        const res = await fetch(firstScene.panoramaUrl, { signal: abortController.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        if (disposed) return;

        initialObjectUrl = URL.createObjectURL(blob);

        const viewer = new Viewer({
          container: host,
          panorama: initialObjectUrl,
          caption: firstScene.title,
          defaultZoomLvl: 45,
          minFov: 35,
          maxFov: 95,
          navbar: false,
          mousewheelCtrlKey: false,
          touchmoveTwoFingers: false,
          moveInertia: 0.85,
          loadingTxt: 'در حال بارگذاری تصویر ۳۶۰ درجه...',
          plugins: [
            [
              MarkersPlugin,
              {
                markers: firstScene.hotspots.map(buildMarkerConfig),
              },
            ],
            [
              AutorotatePlugin,
              {
                autostartDelay: 2500,
                autostartOnIdle: true,
                autorotateSpeed: '0.7rpm',
              },
            ],
          ],
        });

        const markersPlugin = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
        const autorotatePlugin = viewer.getPlugin<AutorotatePlugin>(AutorotatePlugin);

        viewerInstance = viewer;
        viewerRef.current = viewer;
        markersPluginRef.current = markersPlugin ?? null;
        autorotateRef.current = autorotatePlugin ?? null;

        const handleReady = () => {
          if (disposed) return;
          setViewerError(null);
          setIsReady(true);
          setYaw(viewer.getPosition().yaw);
        };

        const handlePanoramaError = () => {
          if (disposed) return;
          setViewerError('بارگذاری تصویر پانورامای ۳۶۰ درجه انجام نشد.');
          setIsReady(true);
        };

        const handlePositionUpdated = (e: ViewerEvents.PositionUpdatedEvent) => {
          if (disposed) return;
          setYaw(e.position.yaw);
        };

        const handleSelectMarker = (e: MarkersEvents.SelectMarkerEvent) => {
          if (disposed) return;
          const hotspot = e.marker.data as TourHotspot | undefined;
          if (!hotspot) return;

          if (hotspot.type === 'navigation' && hotspot.targetSceneId) {
            navigateToScene(hotspot.targetSceneId);
          } else if (hotspot.type === 'info') {
            setActiveInfoHotspot(hotspot);
          }
        };

        viewer.addEventListener('ready', handleReady);
        viewer.addEventListener('panorama-error', handlePanoramaError);
        viewer.addEventListener('position-updated', handlePositionUpdated);
        markersPlugin?.addEventListener('select-marker', handleSelectMarker);
      } catch (err) {
        if (disposed || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setViewerError('بارگذاری تصویر پانورامای ۳۶۰ درجه انجام نشد.');
        setIsReady(true);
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
      autorotateRef.current = null;
    };
  }, [navigateToScene]);

  // Keep fullscreen state synced with browser
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleAutoRotate = () => {
    const plugin = autorotateRef.current;
    if (!plugin) return;
    if (isAutoRotating) {
      plugin.stop();
      setIsAutoRotating(false);
    } else {
      plugin.start();
      setIsAutoRotating(true);
    }
  };

  const toggleFullscreen = async () => {
    const container = rootRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      await container.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  return (
    <div ref={rootRef} className="relative h-screen w-screen overflow-hidden bg-surface-950">
      {/* 360° Photo Sphere container */}
      <div ref={viewerHostRef} className="h-full w-full" />

      {/* Subtle transition overlay */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-20 bg-slate-950/30 transition-opacity duration-300 ${
          isTransitioning ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Initial subtle loading veil */}
      {!isReady && !viewerError && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-surface-950 text-slate-100">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400" />
          <p className="mt-4 text-[13.5px] font-medium text-slate-300">
            در حال آماده‌سازی تور ۳۶۰ درجه...
          </p>
        </div>
      )}

      {/* Error veil if panorama or WebGL fails */}
      {viewerError && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-surface-950 px-6 text-center text-slate-100">
          <p className="text-[15px] font-semibold text-rose-300">{viewerError}</p>
          <p className="mt-2 text-[13px] text-slate-400">
            مطمئن شوید فایل‌های تصویر در مسیر <code className="text-slate-200">public/panoramas/</code> قرار دارند و مرورگر از WebGL پشتیبانی می‌کند.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-sky-500 px-5 py-2.5 text-[13px] font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Top-right floating property & agent card */}
      <AgentFloatingCard tour={tour} />

      {/* Top-left compact player controls (auto-rotate + fullscreen) */}
      <div className="glass-panel pointer-events-auto fixed left-4 top-4 z-30 flex items-center gap-1 rounded-2xl p-1 sm:left-5 sm:top-5">
        <button
          type="button"
          onClick={toggleAutoRotate}
          title={isAutoRotating ? 'توقف چرخش خودکار' : 'شروع چرخش خودکار'}
          aria-label={isAutoRotating ? 'توقف چرخش خودکار' : 'شروع چرخش خودکار'}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-medium transition ${
            isAutoRotating
              ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/35'
              : 'text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          {isAutoRotating ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">چرخش خودکار</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه'}
          aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه'}
          className="flex items-center justify-center rounded-xl p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Info Hotspot detail popup card */}
      {activeInfoHotspot && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={activeInfoHotspot.label}
          className="glass-panel-strong fixed left-4 right-4 bottom-24 z-40 mx-auto max-w-[360px] rounded-2xl p-4 sm:left-5 sm:right-auto sm:bottom-24 sm:mx-0"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/18 text-amber-300">
                <Info className="h-4 w-4" />
              </span>
              <div>
                <span className="block text-[10.5px] font-medium text-amber-300">
                  نقطه اطلاعاتی فضا
                </span>
                <h3 className="text-[14.5px] font-bold text-white">
                  {activeInfoHotspot.label}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveInfoHotspot(null)}
              aria-label="بستن توضیحات"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/8 text-slate-300 transition hover:bg-white/16 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {activeInfoHotspot.description && (
            <p className="mt-3 text-[13px] leading-7 text-slate-200/90">
              {activeInfoHotspot.description}
            </p>
          )}
        </div>
      )}

      {/* Bottom-center glassmorphic room switcher */}
      <SceneSwitcherBar
        scenes={tour.scenes}
        activeSceneId={activeSceneId}
        onSelectScene={navigateToScene}
      />

      {/* Bottom-right interactive 2D floorplan + live radar cone */}
      <FloorPlanWidget
        scenes={tour.scenes}
        activeSceneId={activeSceneId}
        yawRadians={yaw}
        onSelectScene={navigateToScene}
      />
    </div>
  );
}
