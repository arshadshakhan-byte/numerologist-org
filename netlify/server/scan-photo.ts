// Read a size-limited form and validate the uploaded JPEG.
export async function readForm(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      // Keep reading without storing, so the sender still gets a proper answer.
      if (size <= maxBytes) chunks.push(value);
      else chunks.length = 0;
      if (size > maxBytes * 10) {
        await reader.cancel();
        return null;
      }
    }
    if (size > maxBytes) return null;
    const type = request.headers.get("Content-Type") ?? "";
    return await new Response(Buffer.concat(chunks), { headers: { "Content-Type": type } }).formData();
  } catch {
    return null;
  }
}

export async function readPhoto(form: FormData) {
  const photo = form.get("photo");
  if (!(photo instanceof File)) return null;
  const bytes = Buffer.from(await photo.arrayBuffer());
  const isJpeg = bytes.length > 100 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return isJpeg ? bytes : null;
}
