import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { api, currentUser } from '../server/security.js';
import { limited } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';

export default api(async (req, res) => {
 const user = await currentUser(req);
 await requireSection(user, 'presentations');
 const url = new URL(req.url, 'http://ashyqlab.local');
 const route = url.searchParams.get('route') || '';
 const id = url.searchParams.get('id') || '';
 if (['generate', 'regenerate', 'image-generate'].includes(route)) {
  await limited('generation:' + user.id, 30, 900000);
 }
 if (['pdf', 'pptx', 'image-upload'].includes(route)) await limited('slides:' + user.id, 60, 900000);
 const {handleSlideRequest} = await import('../server/vendor/slideai.js');
 const headers = new Headers();
 for (const key of ['accept', 'content-type', 'x-stream-stages']) {
  if (req.headers[key]) headers.set(key, req.headers[key]);
 }
 const request = new Request(url, {
  method: req.method, headers,
  body: req.method === 'POST' ? JSON.stringify(req.body) : undefined
 });
 const output = await handleSlideRequest(user, route, id, request);
 res.statusCode = output.status;
 for (const [key, value] of output.headers) {
  if (key !== 'connection') res.setHeader(key, value);
 }
 if (!output.body) return res.end();
 try {
  await pipeline(Readable.fromWeb(output.body), res);
 } catch (error) {
  if (!res.destroyed && !res.headersSent) throw error;
 }
});
