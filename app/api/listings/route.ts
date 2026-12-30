import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { z } from 'zod';
import { database, getListing, ownerId } from '@/lib/database';
import { priceLabel, publishIssue } from '@/lib/listings';

const text = z.string().trim().max(100);
const id = z.uuid();
const sceneId = z.union([id, z.string().regex(/^[a-f0-9]{32}$/)]);
const percent = z.number().min(0).max(100);
const schema = z.object({
  id: z.union([id, z.literal('')]), revision: z.int().nonnegative(),
  status: z.enum(['draft', 'published']), title: text, neighborhood: text,
  subtitle: z.string().trim().max(2000), area: z.int().min(0).max(100000),
  rooms: z.int().min(0).max(99), floor: text, price: z.int().nonnegative(),
  agentName: text, agentPhone: text, agentRole: text,
  scenes: z.array(z.object({
    id: sceneId, title: text, photo: z.boolean().optional(), panoramaUrl: z.string().max(200), northOffset: z.number().min(-360).max(360),
    floorPlanPos: z.object({ x: percent, y: percent }),
    hotspots: z.array(z.object({
      id: text.regex(/^hs-[\w-]+$/), type: z.enum(['navigation', 'info']), label: text.min(1),
      description: z.string().max(1000).optional(), targetSceneId: sceneId.optional(),
      yaw: z.number().min(-7).max(7), pitch: z.number().min(-1.58).max(1.58),
    })).max(80),
  })).max(12),
});

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const conflict = () => fail('آگهی در پنجره دیگری تغییر کرده است. صفحه را تازه کنید.', 409);

async function convert(file: File) {
  const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 34000000 });
  const { autoOrient: { width, height }, format } = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(format) || Math.max(width, height) < 640) throw new Error('invalid image');
  const photo = width < 800 || Math.abs(width / height - 2) > 0.05;
  image.autoOrient();
  const full = await image.clone().resize({ width: photo ? 2400 : 6144, withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
  const preview = await image.resize(800, 600, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer();
  return { path: `/api/images/${randomUUID()}`, full, preview, photo };
}

export async function POST(request: Request) {
  if (request.headers.get('x-nama') !== 'panel') return fail('درخواست نامعتبر', 403);
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 42 * 1024 * 1024) return fail('حجم کل نباید از ۴۰ مگابایت بیشتر باشد.', 413);
  const form = await request.formData().catch(() => null);
  if (!form) return fail('فرم نامعتبر است.');
  const owner = (await ownerId()) || randomUUID();
  const db = database();
  if (form.get('action') === 'delete') {
    const result = db.prepare('DELETE FROM listings WHERE id=? AND owner=? AND revision=?')
      .run(String(form.get('id')), owner, Number(form.get('revision')));
    return result.changes ? NextResponse.json({ ok: true }) : conflict();
  }
  let input: unknown;
  try {
    input = JSON.parse(String(form.get('data')));
  } catch {
    return fail('فرم نامعتبر است.');
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail('مقادیر فرم یا تعداد تصاویر و نقاط معتبر نیست.');
  const data = parsed.data;
  const previous = data.id ? getListing(data.id, owner) : undefined;
  if ((data.id && !previous) || data.revision !== (previous?.revision ?? 0)) return conflict();
  const tour = { ...data, id: data.id || randomUUID(), revision: data.revision + 1, priceText: priceLabel(data.price) };
  const issue = publishIssue(tour);
  if (issue && tour.status === 'published') return fail(issue.message);
  if (!tour.title) return fail('عنوان آگهی را وارد کنید.');
  const ids = new Set(tour.scenes.map(s => s.id));
  if (ids.size !== tour.scenes.length) return fail('فضای تکراری');
  const images = [];
  for (const scene of tour.scenes) {
    const file = form.get(scene.id);
    const existing = previous?.scenes.find(s => s.id === scene.id);
    if (!existing && file instanceof File && file.size <= 12 * 1024 * 1024) {
      const image = await convert(file).catch(() => null);
      if (!image) return fail(`تصویر «${scene.title}» باز نشد. یک عکس معتبر با ضلع بزرگ‌تر حداقل ۶۴۰ پیکسل انتخاب کنید.`);
      images.push(image);
      scene.panoramaUrl = image.path;
      scene.photo = image.photo;
    } else if (!existing || file || existing.panoramaUrl !== scene.panoramaUrl) {
      return fail('تصویر معتبر با حجم حداکثر ۱۲ مگابایت انتخاب کنید.');
    } else {
      scene.photo = existing.photo;
    }
  }
  const panoramas = new Set(tour.scenes.filter(scene => !scene.photo).map(scene => scene.id));
  for (const scene of tour.scenes) {
    const points = scene.hotspots;
    if ((scene.photo && points.length) || new Set(points.map(p => p.id)).size !== points.length || points.some(p =>
      p.type === 'navigation' && (!p.targetSceneId || p.targetSceneId === scene.id || !panoramas.has(p.targetSceneId))
    )) return fail('مقصد نقاط انتقال را بررسی کنید.');
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const values = [Number(tour.status === 'published'), tour.revision, Date.now(), JSON.stringify(tour), tour.id, owner];
    if (previous) {
      const result = db.prepare('UPDATE listings SET visible=?, revision=?, updated=?, data=? WHERE id=? AND owner=? AND revision=?')
        .run(...values, previous.revision);
      if (!result.changes) {
        db.exec('ROLLBACK');
        return conflict();
      }
      for (const old of previous.scenes) {
        if (!ids.has(old.id)) db.prepare('DELETE FROM images WHERE listing=? AND path=?').run(tour.id, old.panoramaUrl);
      }
    } else {
      db.prepare('INSERT INTO listings(visible,revision,updated,data,id,owner) VALUES (?,?,?,?,?,?)').run(...values);
    }
    for (const image of images) {
      db.prepare('INSERT INTO images VALUES (?,?,?,?)').run(image.path, tour.id, image.full, image.preview);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const response = NextResponse.json(tour);
  response.cookies.set('nama-owner', owner, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: 31536000, secure: new URL(request.url).protocol === 'https:',
  });
  return response;
}
