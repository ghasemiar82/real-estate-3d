import { Suspense } from 'react';
import SiteHeader from '@/components/SiteHeader';
import Homes from '@/components/Homes';

export default function Home() {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت آگهی‌ها…</p>}><Homes/></Suspense></>;
}
