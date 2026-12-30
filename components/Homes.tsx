import { connection } from 'next/server';
import { listings } from '@/lib/database';
import Catalog from './Catalog';

export default async function Homes({ saved = false }: { saved?: boolean }) {
  await connection();
  return <Catalog tours={listings()} saved={saved}/>;
}
