import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import ListingForm from '@/components/panel/ListingForm';
import { getListing, ownerId } from '@/lib/database';
import { emptyListing } from '@/lib/listings';

export const metadata = { title: 'ثبت و ویرایش ملک' };
async function Form({ params, searchParams }: PageProps<'/panel/[id]'>) {
  const { id } = await params;
  const tour = id === 'new' ? emptyListing() : getListing(id, await ownerId());
  if (!tour) notFound();
  const publishing = (await searchParams).publish === '1';
  return <ListingForm key={`${id}-${publishing}`} initial={tour} publishing={publishing}/>;
}
export default function EditListing(props: PageProps<'/panel/[id]'>) {
  return <><SiteHeader/><Suspense fallback={<p className="loading">در حال دریافت مشخصات…</p>}><Form {...props}/></Suspense></>;
}
