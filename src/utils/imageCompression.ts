const MAX_BASE64_LENGTH = 180_000;
const MAX_DIMENSION = 1280;

export async function compressImageToBase64(file: File): Promise<string> {
  const imageBitmap = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Peramban tidak mendukung pemrosesan gambar.');
  }

  let width = imageBitmap.width;
  let height = imageBitmap.height;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  let currentWidth = width;
  let currentHeight = height;

  for (let pass = 0; pass < 4; pass++) {
    canvas.width = currentWidth;
    canvas.height = currentHeight;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, currentWidth, currentHeight);
    ctx.drawImage(imageBitmap, 0, 0, currentWidth, currentHeight);

    for (const quality of [0.82, 0.68, 0.54, 0.42]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const rawBase64 = dataUrl.split(',')[1] ?? '';
      if (rawBase64.length >= 100 && rawBase64.length <= MAX_BASE64_LENGTH) {
        return rawBase64;
      }
    }

    currentWidth = Math.max(320, Math.round(currentWidth * 0.72));
    currentHeight = Math.max(240, Math.round(currentHeight * 0.72));
  }

  throw new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan foto lain.');
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca berkas gambar. Pastikan format JPG/PNG/WebP.'));
    };
    img.src = url;
  });
}

export function toImageDataUrl(rawOrDataUrl?: string | null): string | null {
  if (!rawOrDataUrl || rawOrDataUrl.trim().length < 20) return null;
  if (rawOrDataUrl.startsWith('data:')) return rawOrDataUrl;
  return `data:image/jpeg;base64,${rawOrDataUrl}`;
}

export function estimateBase64Kb(base64?: string | null): number {
  if (!base64) return 0;
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  return Math.max(1, Math.round((clean.length * 3) / 4 / 1024));
}
