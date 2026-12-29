import type { MarkerConfig } from '@photo-sphere-viewer/markers-plugin';
import type { TourHotspot } from '@/types/tour';

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const NAV_ICON_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m18 15-6-6-6 6"/>
  </svg>
`;

const INFO_ICON_SVG = `
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 16v-4"/>
    <path d="M12 8h.01"/>
  </svg>
`;

export function buildMarkerConfig(hotspot: TourHotspot): MarkerConfig {
  const isNav = hotspot.type === 'navigation';
  const safeLabel = escapeHtml(hotspot.label);

  const html = `
    <div class="psv-hotspot-wrap ${isNav ? 'psv-hotspot-nav' : 'psv-hotspot-info'}" data-hotspot-id="${escapeHtml(hotspot.id)}">
      <div class="psv-hotspot-dot">
        ${isNav ? NAV_ICON_SVG : INFO_ICON_SVG}
      </div>
      <span class="psv-hotspot-label">${safeLabel}</span>
    </div>
  `;

  return {
    id: hotspot.id,
    position: { yaw: hotspot.yaw, pitch: hotspot.pitch },
    html,
    anchor: 'center left',
    data: hotspot,
  };
}

export function toPersianDigits(input: string | number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}
