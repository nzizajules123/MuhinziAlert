/**
 * Plant photo upload for the AI plant doctor.
 *
 *   POST /images/upload  { imageBase64, name? }  ->  { url, displayUrl, thumbUrl, mediumUrl, deleteUrl, id }
 *
 * The image is stored on ImgBB with the server's IMGBB_API_KEY (never shipped in the app).
 * The app then saves the returned URL in Firebase together with the diagnosis.
 */

const IMGBB_UPLOAD = 'https://api.imgbb.com/1/upload';
const MAX_BYTES = 6 * 1024 * 1024; // app sends resized JPEGs (~150–400 KB); refuse anything huge

const imgbbKey = () => (process.env.IMGBB_API_KEY || '').trim();

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function upload(res, body) {
  if (!imgbbKey()) return json(res, 503, { error: 'IMGBB_API_KEY is not set on the server' });

  const base64 = String(body.imageBase64 || '').replace(/^data:image\/\w+;base64,/, '');
  if (base64.length < 100) return json(res, 400, { error: 'imageBase64 is required' });
  const bytes = Math.floor((base64.length * 3) / 4);
  if (bytes > MAX_BYTES) return json(res, 413, { error: 'image too large' });

  // Only accept real images, checked by their magic bytes: JPEG, PNG, WebP, HEIC/HEIF, AVIF
  const head = Buffer.from(base64.slice(0, 32), 'base64');
  const isJpeg = head[0] === 0xff && head[1] === 0xd8;
  const isPng = head[0] === 0x89 && head[1] === 0x50;
  const isWebp = head.slice(0, 4).toString() === 'RIFF' && head.slice(8, 12).toString() === 'WEBP';
  // ISO-BMFF images (iPhone HEIC, AVIF): "ftyp" box at byte 4, then the brand
  const brand = head.slice(4, 8).toString() === 'ftyp' ? head.slice(8, 12).toString() : '';
  const isHeifFamily = ['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1', 'avif', 'avis'].includes(brand);
  if (!isJpeg && !isPng && !isWebp && !isHeifFamily) {
    return json(res, 415, { error: 'only JPEG, PNG, WebP, HEIC or AVIF images' });
  }

  const name = String(body.name || `plant-${Date.now()}`).replace(/[^\w.-]/g, '').slice(0, 60);
  const form = new URLSearchParams({ image: base64, name });
  const upstream = await fetch(`${IMGBB_UPLOAD}?key=${encodeURIComponent(imgbbKey())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || !data.success || !data.data?.url) {
    console.warn('[ImgBB] upload failed', upstream.status, data.error?.message || '');
    return json(res, 502, { error: 'image upload failed' });
  }
  const d = data.data;
  json(res, 200, {
    id: d.id,
    url: d.url,
    displayUrl: d.display_url,
    thumbUrl: d.thumb?.url || d.url,
    mediumUrl: d.medium?.url || d.display_url || d.url,
    deleteUrl: d.delete_url,
  });
}

module.exports = { upload };
