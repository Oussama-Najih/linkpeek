export const NO_DETAILS = { title: null, description: null, author: null, image: null, postedAt: null };

export const MAX_DESCRIPTION = 5000;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…' };

export const asText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, name) => {
    if (name[0] !== '#') return ENTITIES[name] ?? all;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}

export function plainText(html) {
  if (!html) return null;
  const text = decode(html.replace(/\s+/g, ' ').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, ''));
  return asText(text.replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n'));
}

const asDescription = (text) => text?.slice(0, MAX_DESCRIPTION) ?? null;

export function titleOfCaption(caption) {
  const line = caption?.split('\n')[0].trim();
  return line ? line.replace(/(\s+#[^\s#]+)+$/, '') : null;
}

const OLDEST = Date.UTC(1995, 0);
const OLDEST_ID = Date.UTC(2010, 0);

function asDate(value, oldest = OLDEST) {
  const time = typeof value === 'string' ? Date.parse(value.replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})(\d{2})$/, '$1:$2')) : value;
  return typeof time === 'number' && time >= oldest && time < Date.now() + 86_400_000 ? time : null;
}

const SHORTCODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function dateFromLink(url) {
  const tiktok = url.match(/tiktok\.com\/.*\/(?:video|photo)\/(\d{15,20})/)?.[1];
  if (tiktok) return asDate(Number(BigInt(tiktok) >> BigInt(32)) * 1000, OLDEST_ID);

  const x = url.match(/(?:\/\/|\.)(?:x|twitter)\.com\/.*\/status\/(\d{11,20})/)?.[1];
  if (x) return asDate(Number(BigInt(x) >> BigInt(22)) + 1_288_834_974_657, OLDEST_ID);

  const instagram = url.match(/instagram\.com\/(?:.*\/)?(?:p|reels?|tv)\/([\w-]{10,})/)?.[1];
  if (instagram) {
    let id = BigInt(0);
    for (const letter of instagram.slice(0, 11)) id = id * BigInt(64) + BigInt(SHORTCODE.indexOf(letter));
    return asDate(Number(id >> BigInt(23)) + 1_314_220_021_721, OLDEST_ID);
  }
  return null;
}

const isListing = (url) => /facebook\.com\/marketplace\/(?:.*\/)?item\/\d+/.test(url);

export function detailsPage({ platform, url, embed }) {
  if (platform === 'Web' || isListing(url)) return url;
  if (embed === null) return null;
  if (platform === 'TikTok' || platform === 'YouTube') return url;
  return platform === 'Instagram' || platform === 'Reddit' ? embed : null;
}

function readTikTok(html) {
  const json = html.match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  const item = json
    ? JSON.parse(json).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct
    : undefined;
  if (!item) return NO_DETAILS;
  const caption = asText(item.desc);
  return {
    title: titleOfCaption(caption),
    description: asDescription(caption),
    author: asText(item.author?.nickname) ?? asText(item.author?.uniqueId),
    image: asText(item.video?.cover) ?? asText(item.imagePost?.images?.[0]?.imageURL?.urlList?.[0]),
    postedAt: asDate(Number(item.createTime) * 1000),
  };
}

function readInstagram(html) {
  const caption = plainText(
    html.match(/<div class="Caption">(?:\s*<a class="CaptionUsername"[\s\S]*?<\/a>)?([\s\S]*?)<\/?div/)?.[1],
  );
  const image = html.match(/<img[^>]*class="EmbeddedMediaImage"[^>]*?\ssrc="([^"]+)"/)?.[1];
  return {
    title: titleOfCaption(caption),
    description: asDescription(caption),
    author: plainText(html.match(/class="UsernameText"[^>]*>([^<]+)/)?.[1]),
    image: image ? decode(image) : null,
    postedAt: null,
  };
}

function readReddit(html) {
  return {
    ...NO_DETAILS,
    description: asDescription(plainText(html.match(/<div id="\w+-post-rtjson-content"[^>]*>([\s\S]*?)<\/div>/)?.[1])),
    postedAt: asDate(html.match(/<faceplate-timeago[^>]*\sts="([^"]+)"/)?.[1]),
  };
}

function readTags(html) {
  const tags = {};
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const name = tag.match(/\s(?:property|name|itemprop)=["']([^"']+)["']/i)?.[1].toLowerCase();
    const content = tag.match(/\scontent=(?:"([^"]*)"|'([^']*)')/i);
    if (name && content) tags[name] ??= decode(content[1] ?? content[2] ?? '');
  }
  return {
    title: asText(tags['og:title']) ?? plainText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),
    description: asDescription(asText(tags['og:description']) ?? asText(tags.description)),
    author: null,
    image: asText(tags['og:image']),
    postedAt: asDate(tags['article:published_time'] ?? tags.datepublished ?? html.match(/"datePublished":\s*"([^"]+)"/)?.[1]),
  };
}

function readListing(html) {
  if (!/<meta[^>]*og:url[^>]*\/item\/\d+/i.test(html)) return NO_DETAILS;
  const tags = readTags(html);
  const listing = html.match(/"redacted_description":\{"text":("(?:[^"\\]|\\.)*")\},"creation_time":(\d+)/);
  const seller = html.match(/"marketplace_listing_seller":\{"__typename":"\w+","name":("(?:[^"\\]|\\.)*")/)?.[1];
  return {
    ...tags,
    author: seller ? asText(JSON.parse(seller)) : null,
    description: asDescription(listing ? asText(JSON.parse(listing[1])) : null) ?? tags.description,
    postedAt: listing ? asDate(Number(listing[2]) * 1000) : null,
  };
}

function readYouTube(html) {
  const full = html.match(/"shortDescription":("(?:[^"\\]|\\.)*")/)?.[1];
  return {
    ...NO_DETAILS,
    description: asDescription(full ? asText(JSON.parse(full)) : null),
    postedAt: readTags(html).postedAt,
  };
}

export function readDetails(platform, html) {
  switch (platform) {
    case 'TikTok': return readTikTok(html);
    case 'Instagram': return readInstagram(html);
    case 'Reddit': return readReddit(html);
    case 'YouTube': return readYouTube(html);
    case 'Facebook': return readListing(html);
    default: return readTags(html);
  }
}

export const formatDate = (time) =>
  new Date(time).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
