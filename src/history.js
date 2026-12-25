import AsyncStorage from '@react-native-async-storage/async-storage';

import { asText, dateFromLink, MAX_DESCRIPTION } from './details';
import { cleanLink, identify } from './links';
import { defaultTitle, mergePosts } from './preview';

const KEY = 'linkpeek.history.v1';
const LIMIT_KEY = 'linkpeek.limit.v1';

export const LIMITS = [20, 50, 100, 200];
export const DEFAULT_LIMIT = 50;

export async function readLimit() {
  try {
    const value = Number(await AsyncStorage.getItem(LIMIT_KEY));
    return LIMITS.includes(value) ? value : DEFAULT_LIMIT;
  } catch {
    return DEFAULT_LIMIT;
  }
}

export const writeLimit = (limit) => AsyncStorage.setItem(LIMIT_KEY, String(limit)).catch(() => {});

function oldTitle({ title, platform }) {
  if (title === 'Marketplace listing') return 'Annonce Marketplace';
  return title === `${platform} post` ? `Publication ${platform}` : null;
}

export async function readHistory() {
  try {
    const value = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.map((p) => ({
      ...p,
      title: oldTitle(p) ?? p.title, description: p.description ?? null, postedAt: p.postedAt ?? dateFromLink(p.url),
      picture: p.picture ?? null, pending: p.pending ?? true,
    }));
  } catch {
    return [];
  }
}

export const writeHistory = (posts) => AsyncStorage.setItem(KEY, JSON.stringify(posts)).catch(() => {});

export function addToHistory(posts, added, limit) {
  const ids = new Set(added.map((p) => p.id));
  const merged = added.map((post) => {
    const old = posts.find((p) => p.id === post.id);
    return old ? mergePosts(old, post) : post;
  });
  return [...merged, ...posts.filter((p) => !ids.has(p.id))].slice(0, limit);
}

export function replaceInHistory(posts, id, next) {
  if (!posts.some((p) => p.id === id)) return posts;
  return posts.flatMap((p) => {
    if (p.id === id) return [{ ...next, savedAt: p.savedAt }];
    return p.id === next.id ? [] : [p];
  });
}

export const backupName = () => `linkpeek-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;

const isoDate = (time) => (time === null ? null : new Date(time).toISOString());

export function backupText(posts) {
  const links = posts.map(({ platform, url, title, description, author, image, postedAt, savedAt }) => ({
    platform, url, title, description, author, image, postedAt: isoDate(postedAt), savedAt: isoDate(savedAt),
  }));
  return JSON.stringify({ app: 'LinkPeek', format: 1, exportedAt: new Date().toISOString(), links }, null, 2);
}

export function readBackup(text) {
  let links;
  try {
    const data = JSON.parse(text.replace(/^\uFEFF/, ''));
    links = data?.app === 'LinkPeek' ? data.links : null;
  } catch {
    return null;
  }
  if (!Array.isArray(links)) return null;

  const time = (value) => (typeof value === 'string' && Date.parse(value)) || null;
  const posts = links.flatMap((link) => {
    const url = typeof link?.url === 'string' ? cleanLink(link.url) : null;
    if (!link || !url) return [];
    const target = identify(url);
    const title = asText(link.title);
    const image = asText(link.image);
    return [{
      ...target,
      id: url,
      title: title ?? defaultTitle(target),
      description: asText(link.description)?.slice(0, MAX_DESCRIPTION) ?? null,
      author: asText(link.author),
      image: image?.startsWith('https://') ? image : null,
      postedAt: time(link.postedAt) ?? dateFromLink(url),
      picture: null,
      pending: title === null || title === defaultTitle(target),
      savedAt: time(link.savedAt) ?? Date.now(),
    }];
  });
  return [...new Map(posts.map((p) => [p.id, p])).values()];
}

export function importIntoHistory(posts, imported, limit) {
  const ids = new Set(posts.map((p) => p.id));
  const missing = imported.filter((p) => !ids.has(p.id)).sort((a, b) => b.savedAt - a.savedAt);
  const added = missing.slice(0, Math.max(0, limit - posts.length));
  return {
    posts: [...posts, ...added].sort((a, b) => b.savedAt - a.savedAt),
    added: added.length,
    known: imported.length - missing.length,
    noRoom: missing.length - added.length,
  };
}
