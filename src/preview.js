import { asText, dateFromLink, detailsPage, NO_DETAILS, plainText, readDetails, titleOfCaption } from './details';
import { cleanLink, identify, isShortLink } from './links';

const TIMEOUT_MS = 20_000;
const HEADERS = { 'User-Agent': 'LinkPeek/1.0' };
const PAGE_HEADERS = { ...HEADERS, Accept: 'text/html,application/xhtml+xml' };

async function request(url, read, headers = HEADERS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await read(await fetch(url, { headers, signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function followShortLink(link) {
  if (!isShortLink(link)) return { value: link, failed: false };
  try {
    const final = new URL(await request(link, (r) => r.url));
    const next = /(^|\.)facebook\.com$/.test(final.hostname) && final.pathname.startsWith('/login')
      ? final.searchParams.get('next') ?? link
      : final.href;
    return { value: cleanLink(next) ?? link, failed: false };
  } catch {
    return { value: link, failed: true };
  }
}

export function defaultTitle({ platform, url }) {
  if (platform === 'Web') return new URL(url).hostname.replace(/^www\./, '');
  if (platform === 'Facebook' && new URL(url).pathname.startsWith('/marketplace/')) return 'Annonce Marketplace';
  return `Publication ${platform}`;
}

async function loadOembed({ platform, oembed }) {
  if (!oembed) return { value: NO_DETAILS, failed: false };
  try {
    const data = await request(oembed, async (r) => (r.ok ? await r.json() : {}));
    const text = platform === 'X' && typeof data.html === 'string'
      ? plainText(data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1])
      : null;
    const value = {
      title: asText(data.title) ?? titleOfCaption(text),
      description: text,
      author: asText(data.author_name),
      image: asText(data.thumbnail_url),
      postedAt: null,
    };
    return { value, failed: false };
  } catch {
    return { value: NO_DETAILS, failed: true };
  }
}

async function loadDetails(target) {
  const page = detailsPage(target);
  if (!page) return { value: NO_DETAILS, failed: false };
  let html;
  try {
    html = await request(page, (r) =>
      (r.ok && r.headers.get('content-type')?.includes('html') ? r.text() : ''), PAGE_HEADERS);
  } catch {
    return { value: NO_DETAILS, failed: true };
  }
  try {
    return { value: readDetails(target.platform, html), failed: false };
  } catch {
    return { value: NO_DETAILS, failed: false };
  }
}

export function draftPost(link) {
  const target = identify(link);
  return {
    ...target,
    ...NO_DETAILS,
    id: target.url,
    title: defaultTitle(target),
    postedAt: dateFromLink(target.url),
    picture: null,
    pending: true,
    savedAt: Date.now(),
  };
}

export async function loadPost(link) {
  const followed = await followShortLink(link);
  const target = identify(followed.value);
  const [fromOembed, fromPage] = await Promise.all([loadOembed(target), loadDetails(target)]);
  const oembed = fromOembed.value;
  const page = fromPage.value;
  const image = oembed.image ?? page.image;
  return {
    ...target,
    id: target.url,
    title: oembed.title ?? page.title ?? defaultTitle(target),
    description: oembed.description ?? page.description,
    author: oembed.author ?? page.author,
    image: image?.startsWith('https://') ? image : null,
    postedAt: page.postedAt ?? dateFromLink(target.url),
    picture: null,
    pending: followed.failed || fromOembed.failed || fromPage.failed,
    savedAt: Date.now(),
  };
}

export function mergePosts(old, fresh) {
  return {
    ...fresh,
    title: fresh.title === defaultTitle(fresh) ? old.title : fresh.title,
    description: fresh.description ?? old.description,
    author: fresh.author ?? old.author,
    image: fresh.image ?? old.image,
    postedAt: fresh.postedAt ?? old.postedAt,
    picture: fresh.picture ?? old.picture,
  };
}
