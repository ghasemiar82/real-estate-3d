import { MOCK_TOUR } from '@/data/mockTour';
import { VirtualTour } from '@/types/tour';

const STORAGE_KEY = 'nama360_virtual_tour_v2';

export function cloneDefaultTour(): VirtualTour {
  return JSON.parse(JSON.stringify(MOCK_TOUR)) as VirtualTour;
}

export function loadTourFromStorage(): VirtualTour {
  if (typeof window === 'undefined') {
    return cloneDefaultTour();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneDefaultTour();
    }
    const parsed = JSON.parse(raw) as VirtualTour;
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      return cloneDefaultTour();
    }
    return { ...cloneDefaultTour(), scenes: parsed.scenes };
  } catch {
    return cloneDefaultTour();
  }
}

export function saveTourToStorage(tour: VirtualTour): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tour));
    return true;
  } catch {
    return false;
  }
}

export function resetTourStorage(): VirtualTour {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return cloneDefaultTour();
}
