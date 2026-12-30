import { Suspense } from 'react';
import SiteHeader from '@/components/SiteHeader';
import Homes from '@/components/Homes';

export const metadata = { title: 'خانه‌های ذخیره‌شده' };
export default function Saved() {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت خانه‌ها…</p>}><Homes saved/></Suspense></>;
}
