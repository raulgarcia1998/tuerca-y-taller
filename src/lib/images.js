/*
  Prepara una foto en el navegador antes de subirla: la redimensiona y la
  convierte a WebP. Así no dependemos de un servicio de transformación de
  imágenes (en Supabase es de pago) y la tienda solo sirve archivos ligeros.
*/
export const IMAGE_SIZES = { large: 1200, small: 600 }

async function toWebp(bitmap, maxWidth) {
  const scale = Math.min(1, maxWidth / bitmap.width)
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
  if (!blob) throw new Error('Este navegador no puede convertir la imagen a WebP.')
  return { blob, width, height }
}

/** Devuelve la versión grande y la pequeña en WebP, con sus medidas. */
export async function prepareImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.')
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen pesa más de 15 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    return {
      large: await toWebp(bitmap, IMAGE_SIZES.large),
      small: await toWebp(bitmap, IMAGE_SIZES.small),
    }
  } finally {
    bitmap.close()
  }
}

/** Ruta de la versión pequeña a partir de la grande: «x/abc.webp» → «x/abc-600.webp». */
export const smallPath = (path) => path.replace(/\.webp$/, `-${IMAGE_SIZES.small}.webp`)
