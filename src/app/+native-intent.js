export function redirectSystemPath({ path }) {
  try {
    return new URL(path).hostname === 'expo-sharing' ? '/' : path;
  } catch {
    return path || '/';
  }
}
