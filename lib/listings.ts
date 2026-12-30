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
  if (!tour.title.trim()) return { step: 0, field: 'title', message: 'عنوان آگهی را وارد کنید.' };
  if (!tour.neighborhood.trim()) return { step: 0, field: 'neighborhood', message: 'شهر و محلهٔ ملک را وارد کنید.' };
  if (!tour.area) return { step: 0, field: 'area', message: 'مساحت ملک را به متر مربع وارد کنید.' };
  if (!tour.agentName.trim()) return { step: 0, field: 'agentName', message: 'نام آگهی‌دهنده را وارد کنید.' };
  if (!/^09\d{9}$/.test(tour.agentPhone)) {
    return { step: 0, field: 'agentPhone', message: 'شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.' };
  }
  if (!tour.scenes.length) return { step: 1, field: 'images', message: 'برای انتشار حداقل یک تصویر انتخاب کنید.' };
  const missingTitle = tour.scenes.findIndex(scene => !scene.title.trim());
  if (missingTitle !== -1) return {
    step: 1, field: `scene-${tour.scenes[missingTitle].id}`,
    message: `برای تصویر ${numberFa(missingTitle + 1)} نام فضا را وارد کنید.`,
  };
}
