export type HotspotType = 'navigation' | 'info';

export interface TourHotspot {
  id: string;
  type: HotspotType;
  label: string;
  description?: string;
  targetSceneId?: string;
  yaw: number;
  pitch: number;
}

export interface TourScene {
  photo?: boolean;
  id: string;
  title: string;
  subtitle?: string;
  panoramaUrl: string;
  floorPlanPos: { x: number; y: number };
  northOffset: number;
  hotspots: TourHotspot[];
}

export interface VirtualTour {
  id: string;
  status: 'draft' | 'published';
  revision: number;
  price: number;
  title: string;
  subtitle: string;
  neighborhood: string;
  area: number;
  rooms: number;
  floor: string;
  priceText: string;
  agentName: string;
  agentRole: string;
  agentPhone: string;
  scenes: TourScene[];
}
