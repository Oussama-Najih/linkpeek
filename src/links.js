const TRACKING = /^(utm_.+|igsh|igshid|si|fbclid|gclid|mibextid|share_id|_r|_t|is_from_webapp|sender_device|web_id|ref_src|ref_url|feature|rdid|share_url|refsrc|wtsid|_rdr|_rdc)$/i;

const SHORT_HOSTS = new Set(['vm.tiktok.com', 'vt.tiktok.com', 'fb.watch', 'redd.it', 't.co', 'bit.ly', 'pin.it']);

export function extractLinks(text) {
  const found = text.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  const links = found.map((raw) => cleanLink(raw.replace(/[)\].,;:!?*_~]+$/, '')));
  return [...new Set(links.filter((l) => l !== null))];
}

export function cleanLink(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const kept = [...url.searchParams.entries()].filter(([key]) => !TRACKING.test(key));
    const query = kept.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    return `${url.protocol}//${url.host}${url.pathname}${query ? `?${query}` : ''}`;
  } catch {
    return null;
  }
}

export function isShortLink(link) {
  const { hostname, pathname } = new URL(link);
  const host = hostname.replace(/^www\./, '');
  if (SHORT_HOSTS.has(host)) return true;
  if (host.endsWith('tiktok.com') && pathname.startsWith('/t/')) return true;
  if (host.endsWith('reddit.com') && /\/s\//.test(pathname)) return true;
  return host.endsWith('facebook.com') && pathname.startsWith('/share/');
}

const isHost = (host, domain) => host === domain || host.endsWith(`.${domain}`);

export function identify(link) {
  const parsed = new URL(link);
  const host = parsed.hostname;
  const path = parsed.pathname;
  const q = encodeURIComponent(link);
  const target = (platform, embed, oembed = null) => ({
    platform, url: link, embed, oembed,
  });

  if (isHost(host, 'tiktok.com')) {
    const id = path.match(/\/(?:video|photo)\/(\d+)/)?.[1];
    return target(
      'TikTok',
      id ? `https://www.tiktok.com/player/v1/${id}?description=1&music_info=1` : null,
      id ? `https://www.tiktok.com/oembed?url=${q}` : null,
    );
  }
  if (isHost(host, 'youtube.com') || host === 'youtu.be') {
    const id = host === 'youtu.be'
      ? path.slice(1).split('/')[0]
      : parsed.searchParams.get('v') ?? path.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1];
    const valid = id && /^[\w-]{11}$/.test(id);
    return target(
      'YouTube',
      valid ? `https://www.youtube.com/embed/${id}?playsinline=1` : null,
      valid ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}` : null,
    );
  }
  if (isHost(host, 'instagram.com')) {
    const post = path.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
    const kind = post?.[1] === 'reels' ? 'reel' : post?.[1];
    return target('Instagram', post ? `https://www.instagram.com/${kind}/${post[2]}/embed/captioned/` : null);
  }
  if (isHost(host, 'x.com') || isHost(host, 'twitter.com')) {
    const id = path.match(/\/status\/(\d+)/)?.[1];
    return target(
      'X',
      id ? `https://platform.twitter.com/embed/Tweet.html?id=${id}` : null,
      id ? `https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(`https://twitter.com/i/status/${id}`)}` : null,
    );
  }
  if (isHost(host, 'facebook.com')) {
    const video = /^\/(reel|watch)\b|\/videos\//.test(path);
    const post = /\/(posts|photos)\/|^\/(permalink|story|photo)(\.php)?\/?$/.test(path);
    if (path.startsWith('/groups/') || (!video && !post)) return target('Facebook', null);
    const href = encodeURIComponent(`https://www.facebook.com${path}${parsed.search}`);
    return target('Facebook', `https://www.facebook.com/plugins/${video ? 'video' : 'post'}.php?href=${href}&show_text=true`);
  }
  if (isHost(host, 'reddit.com')) {
    const post = /\/comments\//.test(path);
    return target('Reddit', post ? `https://embed.reddit.com${path}` : null, post ? `https://www.reddit.com/oembed?url=${q}` : null);
  }
  return target('Web', null);
}
