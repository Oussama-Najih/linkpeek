import { Directory, File, Paths } from 'expo-file-system';

const TIMEOUT_MS = 30_000;

const folder = () => new Directory(Paths.document, 'pictures');

export async function savePicture(url) {
  folder().create({ idempotent: true, intermediates: true });
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    await File.downloadFileAsync(url, new File(folder(), name), { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
  return name;
}

export const pictureUri = (name) => new File(folder(), name).uri;

export function deletePictures(names) {
  for (const name of names) {
    try {
      new File(folder(), name).delete();
    } catch {
    }
  }
}

export function keepOnlyPictures(names) {
  try {
    if (!folder().exists) return;
    deletePictures(folder().list().map((file) => file.name).filter((name) => !names.has(name)));
  } catch {
  }
}
