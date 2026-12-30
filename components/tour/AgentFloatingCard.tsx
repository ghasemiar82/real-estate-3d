import Link from 'next/link';
import { ArrowRight, Phone } from 'lucide-react';
import type { VirtualTour } from '@/types/tour';

export default function AgentFloatingCard({ tour }: { tour: VirtualTour }) {
  return <div className="tour-title row">
    <Link href={tour.status === 'draft' ? '/panel' : `/property/${tour.id}`} className="row">
      <ArrowRight/><div>
        <b>{tour.title}</b>
        <small>{tour.status === 'draft' ? 'بازگشت به پنل' : <><span>مشخصات ملک · </span>{tour.priceText}</>}</small>
      </div>
    </Link>
    {tour.agentPhone && tour.id !== 'demo' && <a className="icon" href={`tel:${tour.agentPhone}`} aria-label={`تماس با ${tour.agentName}`}><Phone/></a>}
  </div>;
}
