import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { query } from '../../server/db.js';
import { normalizePresentation } from '@/lib/presentation-engine';
import { slideOwner, storeImage } from './storage';

const directory = path.resolve('slideai');
const databasePath = path.join(directory, 'prisma', 'dev.db');
const imageDirectory = path.join(directory, 'public', 'generated-images');
const prefix = 'slideai-archive-';
const mimeTypes: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml'
};

type ArchiveRow = Record<string, string | number | boolean> & {
  id: string; slidesJson: string; generationMetaJson: string; createdAt: number; updatedAt: number;
};

function readArchive<T>(statement: string): T[] {
  if (!existsSync(databasePath)) return [];
  const database = new DatabaseSync(databasePath, {readOnly: true});
  try {
    return database.prepare(statement).all() as T[];
  } finally {
    database.close();
  }
}

function archiveId(id: string) {
  return prefix + createHash('sha256').update(slideOwner().id + ':' + id).digest('hex');
}

async function importedIds() {
  const rows = await query("SELECT id FROM ashyq_works WHERE owner_id=$1 AND kind='presentation' AND starts_with(id,$2)", [
    slideOwner().id, prefix
  ]);
  return new Set(rows.map(row => row.id));
}

export async function archiveStatus() {
  const rows = readArchive<{id: string}>('SELECT id FROM Presentation');
  if (!rows.length) return {total: 0, remaining: 0};
  const imported = await importedIds();
  return {total: rows.length, remaining: rows.filter(row => !imported.has(archiveId(row.id))).length};
}

export async function importArchive() {
  const rows = readArchive<ArchiveRow>('SELECT * FROM Presentation ORDER BY updatedAt DESC');
  const existing = await importedIds();
  const images = new Map<string, string | undefined>();
  let imported = 0;
  let failed = 0;

  async function importImage(url?: string) {
    if (!url || !/^\/(?:api\/ai\/images\/file|generated-images)\//.test(url)) return url;
    const file = url.split('/').at(-1)!;
    if (images.has(file)) return images.get(file);
    const extension = file.match(/^[\w-][\w.-]{0,150}\.(png|jpe?g|webp|svg)$/i)?.[1].toLowerCase();
    let imageUrl: string | undefined;
    if (extension) {
      const source = path.join(imageDirectory, file);
      try {
        const info = await stat(source);
        if (info.isFile() && info.size <= 12 * 1024 * 1024) {
          const id = 'archive-' + createHash('sha256').update(slideOwner().id + ':' + file).digest('hex');
          await storeImage(await readFile(source), mimeTypes[extension], extension === 'svg', id);
          imageUrl = '/api/slides?route=image&id=' + id;
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
    images.set(file, imageUrl);
    return imageUrl;
  }

  for (const row of rows) {
    const id = archiveId(row.id);
    if (existing.has(id)) continue;
    try {
      const {slidesJson, generationMetaJson, ...fields} = row;
      const data = normalizePresentation({
        ...fields, id, isDemo: Boolean(fields.isDemo),
        slides: JSON.parse(slidesJson), generationMeta: JSON.parse(generationMetaJson),
        createdAt: new Date(row.createdAt).toISOString(), updatedAt: new Date(row.updatedAt).toISOString()
      });
      if (!data.slides.length || data.slides.length > 60) throw new Error('Некорректное количество слайдов.');
      for (const slide of data.slides) {
        slide.style.backgroundImageUrl = await importImage(slide.style.backgroundImageUrl);
        for (const image of slide.images) image.url = (await importImage(image.url)) || '';
        slide.images = slide.images.filter(image => image.url);
      }
      const payload = JSON.stringify({
        id, userId: slideOwner().id, docType: 'presentation', title: data.title, topic: data.topic, data
      });
      if (Buffer.byteLength(payload) > 3200000) throw new Error('Презентация слишком большая.');
      const result = await query(
        "INSERT INTO ashyq_works(id,owner_id,kind,title,payload,created_at,updated_at) VALUES($1,$2,'presentation',$3,$4::jsonb,$5,$6) ON CONFLICT(id) DO NOTHING RETURNING id",
        [id, slideOwner().id, data.title, payload, row.createdAt, row.updatedAt]
      );
      imported += result.length;
    } catch {
      failed++;
    }
  }
  return {imported, failed, missingImages: [...images.values()].filter(url => !url).length};
}
