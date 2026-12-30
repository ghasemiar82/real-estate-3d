'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Viewer, events as ViewerEvents } from '@photo-sphere-viewer/core';
import { MarkersPlugin, events as MarkersEvents } from '@photo-sphere-viewer/markers-plugin';
import {
  ArrowRight,
  Crosshair,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { saveListing } from '@/lib/saveListing';
import { newSceneId } from '@/lib/listings';
import type { HotspotType, TourHotspot, VirtualTour } from '@/types/tour';
import { loadTourFromStorage, resetTourStorage, saveTourToStorage } from '@/lib/tourStorage';
import { buildMarkerConfig, toPersianDigits } from '@/lib/markers';

interface DraftCoords {
  yaw: number;
  pitch: number;
}

export default function TourEditorStudio({ initialTour }: { initialTour: VirtualTour }) {
  const demo = initialTour.id === 'demo';
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');
  const viewerHostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const markersPluginRef = useRef<MarkersPlugin | null>(null);
  const isAddingRef = useRef<boolean>(false);

  const [tour, setTour] = useState<VirtualTour>(() => demo ? loadTourFromStorage() : initialTour);
  const panoramas = tour.scenes.filter(s => !s.photo);
  const [activeSceneId, setActiveSceneId] = useState<string>(panoramas[0].id);
  const [isAddingMode, setIsAddingMode] = useState<boolean>(false);
  const [pendingCoords, setPendingCoords] = useState<DraftCoords | null>(null);
  const [editingId, setEditingId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Modal form state
  const [hotspotType, setHotspotType] = useState<HotspotType>('navigation');
  const [label, setLabel] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [targetSceneId, setTargetSceneId] = useState<string>(panoramas[1]?.id ?? '');

  const activeScene = useMemo(
    () => tour.scenes.find((s) => s.id === activeSceneId) ?? tour.scenes[0],
    [tour.scenes, activeSceneId]
  );

  const otherScenes = useMemo(
    () => tour.scenes.filter((s) => !s.photo && s.id !== activeScene.id),
    [tour.scenes, activeScene.id]
  );

  const showToast = useCallback((message: string | null) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    isAddingRef.current = isAddingMode;
  }, [isAddingMode]);

  // Initialize Photo Sphere Viewer for editing.
  // Use fetch + per-mount object URL so React Strict Mode double-mount never hits
  // Three.js 0.185 FileLoader's shared aborted request cache.
  useEffect(() => {
    const host = viewerHostRef.current;
    if (!host) return;

    const initial = demo ? loadTourFromStorage() : initialTour;
    const spaces = initial.scenes.filter(s => !s.photo);
    const initialScene = spaces[0];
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
          setEditingId('');
          setPendingCoords({
            yaw: Number(e.data.yaw.toFixed(3)),
            pitch: Number(e.data.pitch.toFixed(3)),
          });
          setLabel('');
          setDescription('');
          setHotspotType(spaces.length > 1 ? 'navigation' : 'info');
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
        setError('تصویر باز نشد. پشتیبانی مرورگر از WebGL و تصویر انتخاب‌شده را بررسی کنید.');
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
  }, [demo, initialTour, showToast]);

  // Sync targetSceneId whenever active scene changes
  const switchScene = async (sceneId: string) => {
    const nextScene = tour.scenes.find((s) => s.id === sceneId);
    const viewer = viewerRef.current;
    const markersPlugin = markersPluginRef.current;
    if (!nextScene || !viewer || !markersPlugin || sceneId === activeSceneId) return;

    if (switching || saving) return;
    setSwitching(true);
    setPendingCoords(null);
    setIsAddingMode(false);

    try {
      markersPlugin.clearMarkers();
      if (await viewer.setPanorama(nextScene.panoramaUrl, { transition: true })) {
        setActiveSceneId(nextScene.id);
        setTargetSceneId(panoramas.find(s => s.id !== nextScene.id)?.id ?? '');
      }
    } catch {
      markersPlugin.setMarkers(activeScene.hotspots.map(buildMarkerConfig));
      setError('بارگذاری این فضا انجام نشد. دوباره تلاش کنید.');
    } finally {
      setSwitching(false);
    }
  };

  // Keep viewer markers synced whenever tour state updates for activeScene
  useEffect(() => {
    const markersPlugin = markersPluginRef.current;
    if (!markersPlugin || !activeScene) return;
    markersPlugin.setMarkers(activeScene.hotspots.map(buildMarkerConfig));
  }, [activeScene]);

  function editHotspot(point: TourHotspot) {
    setIsAddingMode(false);
    setEditingId(point.id);
    setPendingCoords({ yaw: point.yaw, pitch: point.pitch });
    setHotspotType(point.type);
    setLabel(point.label);
    setDescription(point.description ?? '');
    setTargetSceneId(point.targetSceneId ?? otherScenes[0]?.id ?? '');
  }

  const handleCreateHotspot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCoords || !activeScene || !label.trim()) return;

    const newHotspot: TourHotspot = {
      id: editingId || `hs-${newSceneId()}`,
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
          ? { ...scene, hotspots: editingId
              ? scene.hotspots.map(h => h.id === editingId ? newHotspot : h)
              : [...scene.hotspots, newHotspot] }
          : scene
      ),
    }));

    setPendingCoords(null);
    setHasUnsavedChanges(true);
    showToast('برای اعمال تغییرات «ذخیره» را بزنید.');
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

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedChanges]);

  async function save() {
    setSaving(true);
    setError('');
    try {
      if (demo) {
        if (!saveTourToStorage(tour)) throw new Error('ذخیره در مرورگر انجام نشد.');
      } else {
        setTour(await saveListing(tour));
      }
      setHasUnsavedChanges(false);
      showToast('تغییرات تور ذخیره شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    if (!confirm('تغییرات تور نمونه به حالت اولیه برگردد؟')) return;
    setTour(resetTourStorage());
    setHasUnsavedChanges(false);
    setIsAddingMode(false);
    showToast('تور نمونه بازنشانی شد.');
  }

  return <main className="studio">
    <header className="row spread">
      <div className="row"><Link className="icon" href="/panel" aria-label="پنل" onClick={e => {
        if (hasUnsavedChanges && !confirm('بدون ذخیره خارج شوید؟')) e.preventDefault();
      }}><ArrowRight/></Link>
        <div><h1>ویرایش تور</h1><small>{hasUnsavedChanges ? 'تغییرات ذخیره نشده' : demo ? 'نمونه شخصی این مرورگر' : tour.title}</small></div>
      </div>
      <div className="row">
        {demo && <button className="icon" disabled={saving} onClick={reset} aria-label="بازنشانی نمونه"><RotateCcw/></button>}
        <a className="icon" title="پیش‌نمایش نسخه ذخیره‌شده" aria-label="پیش‌نمایش نسخه ذخیره‌شده" href={`/tour/${tour.id}`} target="_blank" rel="noreferrer"><Eye/></a>
        <button className="btn" disabled={saving || !hasUnsavedChanges} onClick={save}><Save/>{saving ? 'ذخیره…' : 'ذخیره'}</button>
      </div>
    </header>
    <div className="workspace">
      <aside>
        <label>فضای فعلی<select disabled={switching || saving} value={activeSceneId} onChange={e => switchScene(e.target.value)}>
          {panoramas.map(scene => <option key={scene.id} value={scene.id}>{scene.title}</option>)}
        </select></label>
        <button className="btn" disabled={switching || saving} onClick={() => {
          showToast(null);
          setIsAddingMode(!isAddingMode);
        }}>
          {isAddingMode ? <><X/>لغو انتخاب</> : <><Plus/>افزودن نقطه</>}
        </button>
        <h2>نقاط این فضا · {toPersianDigits(activeScene.hotspots.length)}</h2>
        {!activeScene.hotspots.length && <p>برای معرفی یک ویژگی یا رفتن به فضای دیگر، یک نقطه روی تصویر بگذارید.</p>}
        {activeScene.hotspots.map(h => <div key={h.id} className="row marker-line">
          <button onClick={() => viewerRef.current?.animate({ yaw: h.yaw, pitch: h.pitch, speed: '4rpm' })}>
            {h.label}<small>{h.type === 'info' ? 'توضیح' : tour.scenes.find(s => s.id === h.targetSceneId)?.title}</small>
          </button>
          <button className="icon" disabled={saving || switching} aria-label={`ویرایش ${h.label}`} onClick={() => editHotspot(h)}><Pencil/></button>
          <button className="icon danger" disabled={saving || switching} aria-label={`حذف ${h.label}`} onClick={() => {
            if (confirm(`نقطه «${h.label}» حذف شود؟`)) handleDeleteHotspot(h.id);
          }}><Trash2/></button>
        </div>)}
        {!demo && tour.scenes.length > 1 && <details className="map-edit">
          <summary>جای فضا روی نقشه</summary>
          <p>موقعیت {activeScene.title} را با انتخاب نقطه‌ای روی نقشه تعیین کنید.</p>
          <button className="map-grid" aria-label="انتخاب موقعیت فضا" disabled={saving || switching} onClick={event => {
            const box = event.currentTarget.getBoundingClientRect();
            const limit = (value: number) => Math.max(8, Math.min(92, Math.round(value * 100)));
            const x = limit((event.clientX - box.left) / box.width);
            const y = limit((event.clientY - box.top) / box.height);
            setTour({ ...tour, scenes: tour.scenes.map(s => s === activeScene ? { ...s, floorPlanPos: { x, y } } : s) });
            setHasUnsavedChanges(true);
          }}>{tour.scenes.map((scene, i) => <span key={scene.id} title={scene.title} aria-current={scene === activeScene}
            style={{ left: `${scene.floorPlanPos.x}%`, top: `${scene.floorPlanPos.y}%` }}>{toPersianDigits(i+1)}</span>)}</button>
        </details>}
      </aside>
      <section className="editor-view">
        <div ref={viewerHostRef} className="sphere"/>
        {isAddingMode && <p className="hint"><Crosshair/>روی محل نقطه در تصویر بزنید.</p>}
        {toast && <p role="status" className="hint">{toast}</p>}
        {error && <button role="alert" className="hint" onClick={() => setError('')}>{error}<X/></button>}
      </section>
    </div>
    {pendingCoords && <div className="modal" onKeyDown={e => {
      if (e.key === 'Escape') setPendingCoords(null);
    }}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label="نقطه جدید" onSubmit={handleCreateHotspot}>
        <div className="row spread"><h2>{editingId ? 'ویرایش نقطه' : 'نقطه جدید'}</h2><button aria-label="بستن" className="icon" type="button" onClick={() => setPendingCoords(null)}><X/></button></div>
        <label>نوع نقطه<select value={hotspotType} onChange={e => setHotspotType(e.target.value as HotspotType)}>
          {otherScenes.length > 0 && <option value="navigation">رفتن به فضای دیگر</option>}<option value="info">توضیح درباره فضا</option>
        </select></label>
        <label>عنوان نقطه<input required maxLength={100} value={label} onChange={e => setLabel(e.target.value)}/></label>
        {hotspotType === 'navigation' ? <label>فضای مقصد<select required value={targetSceneId} onChange={e => setTargetSceneId(e.target.value)}>
          {otherScenes.map(scene => <option key={scene.id} value={scene.id}>{scene.title}</option>)}
        </select></label> : <label>توضیحات<textarea maxLength={1000} value={description} onChange={e => setDescription(e.target.value)}/></label>}
        <button className="btn" disabled={saving || !label.trim()}>{editingId ? 'اعمال ویرایش' : 'ثبت نقطه'}</button>
      </form>
    </div>}
  </main>;
}
