import { database, ownerId } from '@/lib/database';

export async function GET(request: Request, { params }: RouteContext<'/api/images/[id]'>) {
  const { id } = await params;
  const column = new URL(request.url).searchParams.has('preview') ? 'preview' : 'image';
  const row = database().prepare(`SELECT ${column} AS bytes FROM images JOIN listings ON listing=id
    WHERE path=? AND (visible=1 OR owner=?)`).get(`/api/images/${id}`, await ownerId());
  if (!row) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(row.bytes as Uint8Array), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store' },
  });
}
