import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { api, currentUser } from '../server/security.js';
import { limited } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';
import { CREDIT_COSTS, spendCredits, refundCredits } from '../server/credits.js';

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

 let chargeAmount = 0;
 let chargeReason = '';
 if (route === 'generate') {
  chargeAmount = CREDIT_COSTS.presentation_create;
  chargeReason = 'presentation_create';
 } else if (route === 'regenerate') {
  chargeAmount = CREDIT_COSTS.ai_slide_regenerate;
  chargeReason = 'ai_slide_regenerate';
 } else if (route === 'image-generate') {
  chargeAmount = CREDIT_COSTS.ai_image_generate;
  chargeReason = 'ai_image_generate';
 }

 let spendResult = null;
 if (chargeAmount > 0) {
  spendResult = await spendCredits(user, chargeAmount, chargeReason, { route });
 }

 const {handleSlideRequest} = await import('../server/vendor/slideai.js');
 const headers = new Headers();
 for (const key of ['accept', 'content-type', 'x-stream-stages']) {
  if (req.headers[key]) headers.set(key, req.headers[key]);
 }
 const request = new Request(url, {
  method: req.method, headers,
  body: req.method === 'POST' ? JSON.stringify(req.body) : undefined
 });

 let output;
 try {
  output = await handleSlideRequest(user, route, id, request);
 } catch (err) {
  if (spendResult?.charged > 0) await refundCredits(user, spendResult.charged, chargeReason, { route });
  throw err;
 }

 if (output.status >= 400 && spendResult?.charged > 0) {
  await refundCredits(user, spendResult.charged, chargeReason, { route, status: output.status });
 } else if (spendResult?.credits && !spendResult.credits.unlimited) {
  res.setHeader('X-Ashyq-Credits-Remaining', String(spendResult.credits.balance));
 }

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
