// Hands exported files to the user. The desktop saves them with a file dialog; on the phone they
// are written to the app cache and passed to the Android share sheet (Drive, Files/Download,
// mail, chat...). In the web build (browser) they are downloaded instead.
import { Capacitor } from '@capacitor/core'
import { Clipboard } from '@capacitor/clipboard'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export interface ExportFile {
  name: string
  /** text (written as UTF-8) or binary content */
  data: string | Uint8Array
  mime: string
}

function base64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

function download(file: ExportFile) {
  const url = URL.createObjectURL(new Blob([file.data as BlobPart], { type: file.mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** the user closing the share sheet is not an error */
const isCanceled = (e: unknown) => /cancel/i.test((e as Error)?.message ?? '')

/** Saves/shares the files; false when the user closed the share sheet. */
export async function shareFiles(files: ExportFile[], title: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    files.forEach(download)
    return true
  }
  const uris: string[] = []
  for (const file of files) {
    const written = typeof file.data === 'string'
      ? await Filesystem.writeFile({ path: `export/${file.name}`, data: file.data, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true })
      : await Filesystem.writeFile({ path: `export/${file.name}`, data: base64(file.data), directory: Directory.Cache, recursive: true })
    uris.push(written.uri)
  }
  try {
    await Share.share({ title, dialogTitle: title, files: uris })
    return true
  } catch (e) {
    if (isCanceled(e)) return false
    throw e
  }
}

export async function copyText(text: string): Promise<void> {
  if (Capacitor.isNativePlatform()) await Clipboard.write({ string: text })
  else await navigator.clipboard.writeText(text)
}
