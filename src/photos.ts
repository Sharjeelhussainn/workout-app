import { del, get, set } from 'idb-keyval'

/** Shrink a photo to max 1080 px and JPEG, so 14 weeks of photos stay small. */
export async function resizeImage(file: File, max = 1080): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.75)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const savePhoto = (id: string, dataUrl: string) => set(`photo:${id}`, dataUrl)
export const loadPhoto = (id: string) => get<string>(`photo:${id}`)
export const deletePhoto = (id: string) => del(`photo:${id}`)
