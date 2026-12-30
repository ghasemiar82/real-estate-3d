import type { VirtualTour } from '@/types/tour';

async function submit(form: FormData) {
  const response = await fetch('/api/listings', { method: 'POST', body: form, headers: { 'X-Nama': 'panel' } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'ذخیره انجام نشد. دوباره تلاش کنید.');
  return result;
}

export function saveListing(tour: VirtualTour, files?: Map<string, File>): Promise<VirtualTour> {
  const form = new FormData();
  form.set('data', JSON.stringify(tour));
  files?.forEach((file, key) => form.set(key, file));
  return submit(form);
}

export function deleteListing(tour: VirtualTour) {
  const form = new FormData();
  form.set('action', 'delete');
  form.set('id', tour.id);
  form.set('revision', String(tour.revision));
  return submit(form);
}
