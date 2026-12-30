import type { Metadata } from 'next';
import '@fontsource-variable/vazirmatn';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'نما۳۶۰ | بازدید مجازی خانه‌ها', template: '%s | نما۳۶۰' },
  description: 'خانه‌ها را اتاق به اتاق ببینید و برای ملک خود تور مجازی بسازید.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
