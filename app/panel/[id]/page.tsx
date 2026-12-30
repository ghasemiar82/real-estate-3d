import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import ListingForm from '@/components/panel/ListingForm';
import { getListing, ownerId } from '@/lib/database';
import { emptyListing } from '@/lib/listings';

export const metadata = { title: 'ثبت و ویرایش ملک' };
async function Form({ params }: PageProps<'/panel/[id]'>) {
  const { id } = await params;
  const tour = id === 'new' ? emptyListing() : getListing(id, await ownerId());
  if (!tour) notFound();
  return <ListingForm key={id} initial={tour}/>;
}
export default function EditListing(props: PageProps<'/panel/[id]'>) {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت مشخصات…</p>}><Form {...props}/></Suspense></>;
}
