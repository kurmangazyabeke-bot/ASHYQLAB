import { POST as generate } from '@/app/api/ai/generate/route';
import { POST as regenerate } from '@/app/api/ai/slides/regenerate/route';
import { POST as generateImage } from '@/app/api/ai/images/generate/route';
import { POST as uploadImage } from '@/app/api/ai/images/upload/route';
import { GET as aiStatus } from '@/app/api/ai/status/route';
import { GET as imageStatus } from '@/app/api/ai/images/status/route';
import { POST as pdf } from '@/app/api/export/pdf/route';
import { POST as pptx } from '@/app/api/export/pptx/route';
import { listPresentations, patchPresentation, prisma, readImage, removePresentation, savePresentation, withSlideOwner } from './storage';
import { LOCAL_ADMIN_ID } from '../../server/local-admin.js';
import { archiveStatus, importArchive } from './archive';

const missing = () => Response.json({error: 'Презентация недоступна.'}, {status: 404});
const postRoutes = new Map([
  ['generate', generate], ['regenerate', regenerate], ['image-generate', generateImage],
  ['image-upload', uploadImage], ['pdf', pdf], ['pptx', pptx]
]);

export function handleSlideRequest(user: {id: string}, route: string, id: string, request: Request) {
  return withSlideOwner(user, async () => {
    if (user.id === LOCAL_ADMIN_ID) {
      if (route === 'archive-status' && request.method === 'GET') return Response.json(await archiveStatus());
      if (route === 'archive-import' && request.method === 'POST') return Response.json(await importArchive());
    }
    if (request.method === 'GET') {
      if (route === 'status') return aiStatus();
      if (route === 'image-status') return imageStatus();
      if (route === 'list') return Response.json({presentations: await listPresentations()});
      if (route === 'get') {
        const row = await prisma.presentation.findUnique({where: {id}});
        if (!row) return missing();
        const {slidesJson, generationMetaJson, ...presentation} = row;
        return Response.json({presentation});
      }
      if (route === 'image') {
        const image = await readImage(id);
        if (!image) return new Response(null, {status: 404});
        return new Response(new Uint8Array(image.bytes), {headers: {'Content-Type': image.mimeType}});
      }
    }
    if (request.method === 'POST') {
      const handler = postRoutes.get(route);
      if (handler) return handler(request as never);
      if (route === 'save') return Response.json({presentation: await savePresentation(await request.json())});
      if (route === 'patch') {
        const presentation = await patchPresentation(id, await request.json());
        return presentation ? Response.json({presentation}) : missing();
      }
      if (route === 'delete') return await removePresentation(id) ? Response.json({success: true}) : missing();
    }
    return Response.json({error: 'Запрос к редактору не найден.'}, {status: 404});
  });
}
