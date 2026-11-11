export async function readImageBytes(response: Response, maxBytes: number) {
  const reader = response.body?.getReader();
  if (!reader) return null;
  try {
    if (Number(response.headers.get("content-length")) > maxBytes) return null;
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return length ? Buffer.concat(chunks, length) : null;
      length += value.byteLength;
      if (length > maxBytes) return null;
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
