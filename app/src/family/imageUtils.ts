/**
 * DaraBaru Family Space - Image compression utility
 * Compresses images client-side to WebP under ~250KB before upload,
 * keeping the UI snappy and saving mobile bandwidth.
 */

export async function compressImage(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<{ blob: Blob; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    // If not an image, reject
    if (!file.type.startsWith('image/')) {
      reject(new Error('Berkas harus berupa gambar'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Downscale while preserving aspect ratio
        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak didukung di browser ini'));
          return;
        }

        // Draw resized image
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to WebP format with quality setting
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const previewUrl = URL.createObjectURL(blob);
              resolve({ blob, previewUrl });
            } else {
              // Fallback to JPEG if WebP is unsupported
              canvas.toBlob(
                (fallbackBlob) => {
                  if (fallbackBlob) {
                    const previewUrl = URL.createObjectURL(fallbackBlob);
                    resolve({ blob: fallbackBlob, previewUrl });
                  } else {
                    reject(new Error('Kompresi gambar gagal'));
                  }
                },
                'image/jpeg',
                quality
              );
            }
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar untuk dikompres'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar'));
    reader.readAsDataURL(file);
  });
}
