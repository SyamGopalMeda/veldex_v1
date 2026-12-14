/**
 * Social post links → what the website can show. Client-safe (no server imports).
 * Instagram and YouTube play in an on-site player; Facebook opens on Facebook.
 */
export type SocialNetwork = 'instagram' | 'youtube' | 'facebook';

export type SocialPost = {
  id: string;
  type: SocialNetwork;
  title: string;
  caption: string;
  url: string;
  thumbnail: string;
  relatedProject?: string;
  createdAt: string;
};

export type SocialMedia = {
  /** Player URL for the on-site lightbox, or null when the post opens externally. */
  embedUrl: string | null;
  /** Portrait (reels, shorts, Instagram posts) or landscape (YouTube videos). */
  portrait: boolean;
  /** Thumbnail derived from the link when the admin chose none (YouTube only). */
  autoThumb: string | null;
};

const YT_ID = /^[\w-]{11}$/;

export function parseSocialUrl(type: SocialNetwork, raw: string): SocialMedia {
  let u: URL;
  try { u = new URL(raw); } catch { return { embedUrl: null, portrait: false, autoThumb: null }; }
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (type === 'instagram' && host === 'instagram.com') {
    const i = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p));
    const code = i >= 0 ? parts[i + 1] : undefined;
    if (code && /^[\w-]+$/.test(code)) {
      const kind = parts[i] === 'p' ? 'p' : 'reel';
      return { embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`, portrait: true, autoThumb: null };
    }
  }

  if (type === 'youtube' && (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com')) {
    let id = '';
    let portrait = false;
    if (host === 'youtu.be') id = parts[0] ?? '';
    else if (parts[0] === 'shorts') { id = parts[1] ?? ''; portrait = true; }
    else if (parts[0] === 'embed' || parts[0] === 'live') id = parts[1] ?? '';
    else id = u.searchParams.get('v') ?? '';
    if (YT_ID.test(id)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
        portrait,
        autoThumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }

  return { embedUrl: null, portrait: type === 'instagram', autoThumb: null };
}

/** Checks a link belongs to the chosen network. Returns an error message or null. */
export function socialUrlError(type: SocialNetwork, raw: string): string | null {
  let u: URL;
  try { u = new URL(raw); } catch { return 'Paste the full link, starting with https://'; }
  if (u.protocol !== 'https:') return 'The link must start with https://';
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const ok =
    type === 'instagram' ? host === 'instagram.com'
    : type === 'youtube' ? ['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)
    : ['facebook.com', 'fb.watch', 'web.facebook.com'].includes(host);
  return ok ? null : `That link isn't from ${type === 'instagram' ? 'Instagram' : type === 'youtube' ? 'YouTube' : 'Facebook'}.`;
}
