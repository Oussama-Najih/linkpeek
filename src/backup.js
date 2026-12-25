import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

const MAX_SIZE = 10_000_000;

export async function exportBackup(name, content) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(content);
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Exporter la sauvegarde' });
}

export async function pickBackup() {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  if ((picked.result.size ?? 0) > MAX_SIZE) return '';
  return picked.result.text();
}
