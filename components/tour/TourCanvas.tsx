'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Viewer, events as ViewerEvents } from '@photo-sphere-viewer/core';
import { MarkersPlugin, events as MarkersEvents } from '@photo-sphere-viewer/markers-plugin';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import {
  Info,
  ArrowRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { TourHotspot, TourScene, VirtualTour } from '@/types/tour';
import Link from 'next/link';
import { loadTourFromStorage } from '@/lib/tourStorage';
import { buildMarkerConfig } from '@/lib/markers';
import AgentFloatingCard from './AgentFloatingCard';
import FloorPlanWidget from './FloorPlanWidget';
import SceneSwitcherBar from './SceneSwitcherBar';

interface TourCanvasProps {
  initialTour: VirtualTour;
  start: string;
  onPhoto: (id: string) => void;
}

export default function TourCanvas({ initialTour, start, onPhoto }: TourCanvasProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewerHostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersPluginRef = useRef<MarkersPlugin | null>(null);
  const autorotateRef = useRef<AutorotatePlugin | null>(null);
  const [tour] = useState(() => initialTour.id === 'demo' ? loadTourFromStorage() : initialTour);
  const [activeSceneId, setActiveSceneId] = useState(start);
  const scenesRef = useRef<TourScene[]>(tour.scenes);
  const activeSceneIdRef = useRef<string>(activeSceneId);
  const [yaw, setYaw] = useState<number>(0);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [screenMessage, setScreenMessage] = useState('');
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [activeInfoHotspot, setActiveInfoHotspot] = useState<TourHotspot | null>(null);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [viewerError, setViewerError] = useState<string | null>(null);

  // Keep refs synced with latest tour state
  useEffect(() => {
    scenesRef.current = tour.scenes;
    activeSceneIdRef.current = activeSceneId;
  }, [tour.scenes, activeSceneId]);

  const navigating = useRef(false);
  const navigateToScene = useCallback(async (sceneId: string) => {
    const targetScene = scenesRef.current.find((s) => s.id === sceneId);
    const viewer = viewerRef.current;
    const markersPlugin = markersPluginRef.current;
    if (!targetScene || !viewer || !markersPlugin) return;
    if (sceneId === activeSceneIdRef.current || navigating.current) return;
    if (targetScene.photo) return onPhoto(sceneId);
    navigating.current = true;

    setActiveInfoHotspot(null);
    setIsTransitioning(true);
    try {
      markersPlugin.clearMarkers();
      const loaded = await viewer.setPanorama(targetScene.panoramaUrl, {
        transition: true,
        showLoader: false,
      });
      if (!loaded || viewer !== viewerRef.current) return;
      activeSceneIdRef.current = targetScene.id;
      setActiveSceneId(targetScene.id);
      markersPlugin.setMarkers(targetScene.hotspots.map(buildMarkerConfig));
    } catch {
      setViewerError('تصویر این فضا باز نشد.');
    } finally {
      navigating.current = false;
      setIsTransitioning(false);
    }
  }, [onPhoto]);

  // Initialize Photo Sphere Viewer once with strict cleanup for React Strict Mode.
  // We load the panorama via fetch + per-mount object URL to avoid a known
  // Three.js 0.185 FileLoader bug where Strict Mode abort poisons the shared URL map.
  useEffect(() => {
    const host = viewerHostRef.current;
    if (!host) return;

    const firstScene = scenesRef.current.find(s => s.id === start) ?? scenesRef.current[0];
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
                autostartDelay: null,
                autostartOnIdle: false,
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
        autorotatePlugin?.addEventListener('autorotate', event => {
          if (!disposed) setIsAutoRotating(event.autorotateEnabled);
        });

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
  }, [navigateToScene, start]);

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
    plugin.toggle();
  };

  const toggleFullscreen = async () => {
    const container = rootRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) await container.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      setScreenMessage('مرورگر اجازه نمایش تمام‌صفحه را نمی‌دهد.');
      window.setTimeout(() => setScreenMessage(''), 3000);
    }
  };

  return <main ref={rootRef} className="player">
    <div ref={viewerHostRef} className="sphere"/>
    {isTransitioning && <div className="transition-screen"/>}
    {(!isReady || viewerError) && <div className="veil">
      <p role="status">{viewerError || 'در حال دریافت تصویر ۳۶۰ درجه…'}</p>
      {viewerError && <>
        <p>اتصال اینترنت و پشتیبانی مرورگر از WebGL را بررسی کنید.</p>
        <button className="btn" onClick={() => location.reload()}>تلاش دوباره</button>
        <Link className="row" href={tour.status === 'draft' ? '/panel' : `/property/${tour.id}`}><ArrowRight/>بازگشت</Link>
      </>}
    </div>}
    <AgentFloatingCard tour={tour}/>
    {screenMessage && <p role="status" className="screen-alert">{screenMessage}</p>}
    <div className="playback row">
      <button className="icon" onClick={toggleAutoRotate} aria-pressed={isAutoRotating} aria-label={isAutoRotating ? 'توقف چرخش' : 'چرخش خودکار'}>
        {isAutoRotating ? <Pause/> : <Play/>}
      </button>
      <button className="icon" onClick={toggleFullscreen} aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}>
        {isFullscreen ? <Minimize2/> : <Maximize2/>}
      </button>
    </div>
    {activeInfoHotspot && <aside className="point-info" role="dialog" aria-label={activeInfoHotspot.label}>
      <div className="row"><Info/><b>{activeInfoHotspot.label}</b>
        <button className="icon" onClick={() => setActiveInfoHotspot(null)} aria-label="بستن توضیحات"><X/></button>
      </div>
      <p>{activeInfoHotspot.description}</p>
    </aside>}
    <SceneSwitcherBar scenes={tour.scenes} activeSceneId={activeSceneId} onSelectScene={navigateToScene}/>
    <FloorPlanWidget scenes={tour.scenes} activeSceneId={activeSceneId} yawRadians={yaw} onSelectScene={navigateToScene}/>
  </main>;
}
