'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { SectionHead } from '@/components/vx/kit';
import { useSiteSettings } from '@/components/layout/SiteSettingsContext';
import { parseSocialUrl, type SocialNetwork, type SocialPost } from '@/lib/social';

const NETWORK: Record<SocialNetwork, { label: string; open: string }> = {
  instagram: { label: 'Instagram', open: 'View on Instagram' },
  youtube: { label: 'YouTube', open: 'Watch on YouTube' },
  facebook: { label: 'Facebook', open: 'View on Facebook' },
};

function NetworkIcon({ type, size = 14 }: { type: SocialNetwork; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (type === 'youtube') return <svg {...p}><path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>;
  if (type === 'facebook') return <svg {...p}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>;
  return <svg {...p}><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>;
}

/** Images Next can optimise (local files, Firebase Storage, YouTube thumbnails). */
const optimisable = (src: string) => src.startsWith('/') || /^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com|i\.ytimg\.com)\//.test(src);

type Item = SocialPost & { embedUrl: string | null; portrait: boolean; image: string };

/**
 * "Watch our work" — reels and videos added in Admin → Social posts.
 * Cards open an on-site player (Instagram / YouTube); the player loads only when
 * opened, so the page stays fast. Renders nothing when no post is published.
 */
export function SocialShowcase({ posts, num }: { posts: SocialPost[]; num?: string }) {
  const settings = useSiteSettings();
  const items: Item[] = posts.slice(0, 8).map((p) => {
    const m = parseSocialUrl(p.type, p.url);
    return { ...p, embedUrl: m.embedUrl, portrait: m.portrait, image: p.thumbnail || m.autoThumb || '' };
  });
  const playable = items.filter((i) => i.embedUrl);
  const [open, setOpen] = useState<number | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + playable.length) % playable.length)), [playable.length]);

  useEffect(() => {
    if (open === null) { lastFocus.current?.focus(); return; }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && playable.length > 1) step(1);
      else if (e.key === 'ArrowLeft' && playable.length > 1) step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, close, step, playable.length]);

  if (!items.length) return null;
  const profile = settings.social.instagram;
  const current = open === null ? null : playable[open];

  return (
    <section className="vx-sec vx-dark vx-social" aria-label="Watch our work">
      <div className="vx-wrap">
        <SectionHead
            num={num}
            kicker="On site"
            title={['Watch our work', 'in motion.']}
            aside={
              <>
                <p className="vx-body" style={{ margin: 0 }}>Reels and videos from our workshop and recent installations — the same work you see above, moving.</p>
                {profile && (
                  <a href={profile} target="_blank" rel="noopener noreferrer" className="vx-link" style={{ color: '#fff', marginTop: '1.25rem' }}>
                    Follow us on Instagram <ArrowUpRight size={16} />
                  </a>
                )}
              </>
            }
          />

        <ul className="vx-social-track" role="list">
          {items.map((it) => {
            const body = (
              <>
                <span className="vx-social-media">
                  {it.image ? (
                    optimisable(it.image)
                      ? <Image src={it.image} alt="" fill sizes="(max-width: 720px) 72vw, (max-width: 1100px) 33vw, 300px" className={it.image.includes('i.ytimg.com') ? 'is-yt-auto' : undefined} />
                      // eslint-disable-next-line @next/next/no-img-element
                      : <img src={it.image} alt="" loading="lazy" />
                  ) : (
                    <span className="vx-social-placeholder"><NetworkIcon type={it.type} size={40} /></span>
                  )}
                  <span className="vx-social-shade" aria-hidden="true" />
                  <span className="vx-social-badge"><NetworkIcon type={it.type} size={12} />{NETWORK[it.type].label}</span>
                  <span className="vx-social-play" aria-hidden="true">
                    {it.embedUrl ? <Play size={20} fill="currentColor" /> : <ArrowUpRight size={20} />}
                  </span>
                </span>
                <span className="vx-social-text">
                  <span className="vx-social-title">{it.title}</span>
                  {it.caption && <span className="vx-social-caption">{it.caption}</span>}
                </span>
              </>
            );
            return (
              <li key={it.id}>
                {it.embedUrl ? (
                  <button
                    type="button"
                    className="vx-social-card"
                    aria-label={`Play: ${it.title} (${NETWORK[it.type].label})`}
                    onClick={(e) => { lastFocus.current = e.currentTarget; setOpen(playable.findIndex((p) => p.id === it.id)); }}
                  >
                    {body}
                  </button>
                ) : (
                  <a className="vx-social-card" href={it.url} target="_blank" rel="noopener noreferrer" aria-label={`${it.title} — ${NETWORK[it.type].open} (opens in a new tab)`}>
                    {body}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {current && (
        <div className="vx-social-modal" role="dialog" aria-modal="true" aria-label={current.title} onClick={close}>
          <button ref={closeRef} type="button" className="vx-social-close" onClick={close} aria-label="Close video"><X size={22} /></button>
          {playable.length > 1 && (
            <>
              <button type="button" className="vx-social-nav is-prev" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous video"><ChevronLeft size={22} /></button>
              <button type="button" className="vx-social-nav is-next" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next video"><ChevronRight size={22} /></button>
            </>
          )}
          <figure className={`vx-social-frame ${current.portrait ? 'is-portrait' : 'is-landscape'}`} onClick={(e) => e.stopPropagation()}>
            <iframe
              key={current.id}
              src={current.embedUrl!}
              title={current.title}
              loading="eager"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <figcaption>
              <span>{current.title}</span>
              <a href={current.url} target="_blank" rel="noopener noreferrer">{NETWORK[current.type].open} <ArrowUpRight size={14} /></a>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
