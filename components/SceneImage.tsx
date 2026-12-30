import Image from 'next/image';
import type { TourScene } from '@/types/tour';

const covers: Record<string, string> = {
  'living-room': '/living.webp', kitchen: '/kitchen.webp', 'master-bedroom': '/suite.webp', bathroom: '/bath.webp',
};

export default function SceneImage({ scene, priority = false }: { scene: TourScene; priority?: boolean }) {
  const preview = covers[scene.id] ?? `${scene.panoramaUrl}?preview`;
  return <Image src={preview} unoptimized alt={scene.title} fill loading={priority ? 'eager' : 'lazy'} className="object-cover"/>;
}
