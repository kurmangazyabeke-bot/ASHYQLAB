import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { query } from '../../server/db.js';
import { saveWork } from '../../server/works.js';
import { normalizePresentation } from '@/lib/presentation-engine';

type Owner = {id: string};
type Row = {id: string; payload: Record<string, any>; created_at: number | string; updated_at: number | string};
type Fields = Record<string, any>;
const owners = new AsyncLocalStorage<Owner>();
export const withSlideOwner = <T>(owner: Owner, run: () => T) => owners.run(owner, run);
export function slideOwner() {
  const owner = owners.getStore();
  if (!owner) throw new Error('Сессия презентаций отсутствует.');
  return owner;
}

function fromStored(row: Row) {
  const raw = row.payload.data || row.payload.presentationData || row.payload;
  const slides = Array.isArray(raw.slides) ? raw.slides.map((slide: Fields) => {
    const legacyImage = slide.imageUrl || (typeof slide.image === 'string' ? slide.image : '');
    return {
      ...slide, bullets: slide.bullets || slide.points, imageUrl: legacyImage,
      images: slide.images ?? (legacyImage ? undefined : []),
      style: raw.theme ? {
        backgroundColor: raw.theme.backgroundColor,
        textColor: raw.theme.primaryTextColor,
        accentColor: raw.theme.accentColor,
        ...slide.style
      } : slide.style
    };
  }) : [];
  return normalizePresentation({
    ...raw, id: row.id, title: row.payload.title || raw.title, slides,
    createdAt: new Date(Number(row.created_at)).toISOString(),
    updatedAt: new Date(Number(row.updated_at)).toISOString()
  });
}

async function find(id: string) {
  const [row] = await query(
    "SELECT id,payload,created_at,updated_at FROM ashyq_works WHERE id=$1 AND owner_id=$2 AND kind='presentation'",
    [id, slideOwner().id]
  );
  return row ? fromStored(row) : null;
}

function prismaRow(presentation: ReturnType<typeof normalizePresentation>) {
  return {
    ...presentation, slidesJson: JSON.stringify(presentation.slides),
    generationMetaJson: JSON.stringify(presentation.generationMeta || {}),
    createdAt: new Date(presentation.createdAt), updatedAt: new Date(presentation.updatedAt)
  };
}

export async function listPresentations() {
  const rows = await query(
    "SELECT id,payload,created_at,updated_at FROM ashyq_works WHERE owner_id=$1 AND kind='presentation' ORDER BY updated_at DESC,id DESC",
    [slideOwner().id]
  );
  return rows.map(fromStored);
}

export async function savePresentation(input: Fields) {
  const data = normalizePresentation(input);
  if (!Array.isArray(input.slides) || !data.slides.length || data.slides.length > 60) {
    throw new Error('Презентация должна содержать от 1 до 60 слайдов.');
  }
  const result = await saveWork(slideOwner(), {
    id: data.id, title: data.title, docType: 'presentation', topic: data.topic,
    subject: input.subject, grade: input.grade, data
  });
  return {...data, id: result.id, createdAt: result.createdAt, updatedAt: result.updatedAt};
}

function fromFields(fields: Fields) {
  const {slidesJson, generationMetaJson, ...data} = fields;
  return {
    ...data,
    ...(slidesJson !== undefined ? {slides: JSON.parse(slidesJson)} : {}),
    ...(generationMetaJson !== undefined ? {generationMeta: JSON.parse(generationMetaJson)} : {})
  };
}

export async function patchPresentation(id: string, fields: Fields) {
  const current = await find(id);
  if (!current) return null;
  const data = normalizePresentation({...current, ...fields, id});
  const patch: Fields = {};
  for (const key of Object.keys(fields)) {
    if (key !== 'id' && key !== 'createdAt' && key !== 'updatedAt' && key in data) {
      patch[key] = data[key as keyof typeof data];
    }
  }
  if (fields.slides !== undefined) {
    if (!Array.isArray(fields.slides) || !data.slides.length || data.slides.length > 60) throw new Error('Некорректное количество слайдов.');
    patch.slideCount = data.slides.length;
  }
  const json = JSON.stringify(patch);
  if (Buffer.byteLength(JSON.stringify(data)) > 3100000) throw new Error('Презентация слишком большая.');
  const now = Date.now();
  const [row] = await query(
    "UPDATE ashyq_works SET title=COALESCE($3,title),updated_at=$4,payload=payload || jsonb_build_object('title',COALESCE($3,title),'topic',COALESCE($5,payload->>'topic'),'data',COALESCE(payload->'data', $6::jsonb) || $7::jsonb) WHERE id=$1 AND owner_id=$2 AND kind='presentation' RETURNING id,payload,created_at,updated_at",
    [id, slideOwner().id, patch.title || null, now, patch.topic || null, JSON.stringify(current), json]
  );
  return row ? fromStored(row) : null;
}

export async function removePresentation(id: string) {
  const rows = await query(
    "DELETE FROM ashyq_works WHERE id=$1 AND owner_id=$2 AND kind='presentation' RETURNING id",
    [id, slideOwner().id]
  );
  return Boolean(rows.length);
}

export const prisma = {
  presentation: {
    async findUnique({where}: {where: {id: string}}) {
      const presentation = await find(where.id);
      return presentation ? prismaRow(presentation) : null;
    },
    async upsert({where, update, create}: {where: {id: string}; update: Fields; create: Fields}) {
      const current = await find(where.id);
      const saved = current
        ? await patchPresentation(where.id, fromFields(update))
        : await savePresentation({...fromFields(create), id: where.id});
      if (!saved) throw new Error('Презентация недоступна.');
      return prismaRow(saved);
    },
    async update({where, data}: {where: {id: string}; data: Fields}) {
      const saved = await patchPresentation(where.id, fromFields(data));
      if (!saved) throw new Error('Презентация недоступна.');
      return prismaRow(saved);
    }
  }
};

export async function storeImage(bytes: Buffer, mime: string, allowVector = false, id: string = randomUUID()) {
  if (bytes.length > 12 * 1024 * 1024 || !/^image\/(png|jpe?g|webp|avif|svg\+xml)$/i.test(mime)
      || (mime.includes('svg') && !allowVector)) {
    throw new Error('Используйте изображение PNG, JPEG или WebP.');
  }
  const webp = await sharp(bytes, {limitInputPixels: 16000000})
    .rotate().resize({width: 1500, height: 1100, fit: 'inside', withoutEnlargement: true})
    .webp({quality: 84}).toBuffer();
  if (webp.length > 1000000) throw new Error('Размер обработанного изображения превышает лимит.');
  await query(
    "INSERT INTO ashyq_slide_images(id,owner_id,mime_type,bytes) VALUES($1,$2,'image/webp',decode($3,'base64')) ON CONFLICT(id) DO NOTHING",
    [id, slideOwner().id, webp.toString('base64')]
  );
  return id;
}

export async function readImage(id: string) {
  const [row] = await query(
    "SELECT mime_type,encode(bytes,'base64') AS content FROM ashyq_slide_images WHERE id=$1 AND owner_id=$2",
    [id, slideOwner().id]
  );
  return row ? {mimeType: row.mime_type, bytes: Buffer.from(row.content, 'base64')} : null;
}
