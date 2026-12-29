import type { Metadata } from 'next';
import TourEditorWrapper from '@/components/editor/TourEditorWrapper';

export const metadata: Metadata = {
  title: 'استودیو ویرایش تور ۳۶۰°',
  description: 'افزودن، ویرایش و مدیریت هات‌اسپات‌های تور مجازی با ذخیره‌سازی محلی.',
};

export default function EditorPage() {
  return (
    <main className="h-screen w-screen overflow-hidden bg-surface-950">
      <TourEditorWrapper />
    </main>
  );
}
