import type { VirtualTour } from '@/types/tour';

export function latinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, d => String(d.charCodeAt(0) & 15));
}

export const numberFa = (value: number) => value.toLocaleString('fa-IR');

export function hasTour(tour: VirtualTour) {
  return tour.scenes.some(scene => !scene.photo);
}

// Local network previews over HTTP do not expose crypto.randomUUID in browsers.
export function newSceneId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function priceLabel(price: number) {
  if (!price) return 'توافقی';
  if (price % 1_000_000 === 0) {
    return price >= 1_000_000_000
      ? `${numberFa(price / 1_000_000_000)} میلیارد تومان`
      : `${numberFa(price / 1_000_000)} میلیون تومان`;
  }
  return `${numberFa(price)} تومان`;
}

export function emptyListing(): VirtualTour {
  return {
    id: '', title: '', subtitle: '', neighborhood: '', floor: '', area: 0, rooms: 0,
    price: 0, priceText: '', agentName: '', agentPhone: '', agentRole: 'مالک',
    status: 'draft', revision: 0, scenes: [],
  };
}

export function publishIssue(tour: VirtualTour) {
  if (!tour.title.trim() || !tour.neighborhood.trim() || !tour.area) return 'عنوان، محله و متراژ را تکمیل کنید.';
  if (!tour.agentName.trim() || !/^09\d{9}$/.test(tour.agentPhone)) return 'نام و شماره موبایل معتبر وارد کنید.';
  if (!tour.scenes.length || tour.scenes.some(scene => !scene.title.trim())) return 'حداقل یک تصویر با نام فضا لازم است.';
  return '';
}
