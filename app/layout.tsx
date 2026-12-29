import type { Metadata } from 'next';
import { Vazirmatn } from 'next/font/google';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'نما۳۶۰ | سامانه تور مجازی ۳۶۰ درجه املاک',
    template: '%s | نما۳۶۰',
  },
  description:
    'پلتفرم مدرن نمایش و ساخت تور مجازی ۳۶۰ درجه املاک با پلان تعاملی، رادار جهت دید و استودیو ویرایش هات‌اسپات.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full dark`}>
      <body className="min-h-full bg-surface-950 font-sans text-slate-100 antialiased selection:bg-sky-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
