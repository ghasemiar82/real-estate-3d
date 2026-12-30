import { Suspense } from 'react';
import SiteHeader from '@/components/SiteHeader';
import { listings, ownerId } from '@/lib/database';
import Dashboard from '@/components/panel/Dashboard';

export const metadata = { title: 'آگهی‌های من' };
async function MyListings() {
  return <Dashboard tours={listings(await ownerId())}/>;
}

export default function Panel() {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت آگهی‌ها…</p>}><MyListings/></Suspense></>;
}
