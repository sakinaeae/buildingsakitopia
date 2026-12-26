import React from 'react';
import {
  BeholdFeed,
  BeholdPost,
  formatFollowers,
  postPlaceholderColor,
  postThumbnail,
} from '../data/behold';

const PlayBadge: React.FC = () => (
  <span
    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white border border-white/30 pointer-events-none"
    aria-hidden="true"
  >
    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  </span>
);

const isVideoPost = (post: BeholdPost) => Boolean(post.isReel) || post.mediaType === 'VIDEO';

const postAlt = (post: BeholdPost) =>
  post.altText?.trim() || post.prunedCaption?.trim() || post.caption?.trim() || 'Instagram post by @sakitopia';

/** Live username from the feed; static handle only as fetch-failure fallback. */
export const instagramUsername = (feed: BeholdFeed | null | undefined): string =>
  feed?.username?.trim().replace(/^@/, '') || 'sakitopia';

export const instagramProfileUrl = (feed: BeholdFeed | null | undefined): string =>
  `https://www.instagram.com/${instagramUsername(feed)}/`;

/** Live biography flattened for one-line display; fallback matches the old static copy. */
export const instagramBioLine = (feed: BeholdFeed | null | undefined): string =>
  feed?.biography?.trim().replace(/\s*\n\s*/g, ' · ') || 'Art & Design · Bangalore';

/**
 * Live profile bio, line breaks and emoji preserved exactly as on
 * Instagram; static copy is only the fetch-failure fallback.
 */
export const instagramBio = (feed: BeholdFeed | null | undefined): string =>
  feed?.biography?.trim() || 'Art & Design\nBangalore';

/**
 * Instagram profile badge — the shared live badge used above the
 * Content Creation post grid and in the About contact card. Avatar,
 * username, follower count and profile bio all come from the live
 * Behold feed at runtime (static values are only the fetch-failure
 * fallback), and the whole badge links to the live profile derived
 * from the feed username.
 */
export const InstagramBadge: React.FC<{ feed: BeholdFeed | null; lang?: string }> = ({
  feed,
  lang,
}) => {
  const username = instagramUsername(feed);
  const followers = formatFollowers(feed?.followersCount) || '26.4K';
  const bio = instagramBio(feed);
  return (
    <a
      data-ig-badge
      href={instagramProfileUrl(feed)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`@${username} on Instagram, ${followers} followers. ${bio.replace(/\n/g, ', ')}`}
      className="group flex w-full max-w-[430px] items-start gap-3 rounded-[1.35rem] border-2 border-[#171717] bg-[#f7f0e4] py-2.5 pl-2.5 pr-3.5 text-[#171717] no-underline shadow-[3px_3px_0_#171717] transition-transform duration-200 hover:-translate-y-0.5 hover:rotate-0 -rotate-1"
      style={{ fontFamily: "'Bricolage Grotesque', system-ui, sans-serif" }}
    >
      <span className="relative shrink-0">
        <img
          src={feed?.profilePictureUrl || '/assets/img/insta/avatar.png'}
          alt=""
          className="h-11 w-11 rounded-full border-2 border-[#EC7448] object-cover"
          loading="lazy"
        />
        <span
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#171717] bg-[#EC7448] text-white"
          aria-hidden="true"
        >
          <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
            <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <circle cx="17.6" cy="6.4" r="1.6" />
          </svg>
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="truncate text-[15px] font-extrabold tracking-[-0.01em] group-hover:underline">
            @{username}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#171717]/65">
            {followers} {lang === 'fr' ? 'abonnés' : 'followers'}
          </span>
        </span>
        <span
          data-ig-bio
          className="mt-1 whitespace-pre-line text-[12.5px] font-semibold leading-snug text-[#171717]/80"
        >
          {bio}
        </span>
      </span>
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EC7448] text-[13px] font-extrabold text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        aria-hidden="true"
      >
        ↗
      </span>
    </a>
  );
};

/**
 * Latest-posts grid for the Content Creation folder (red panel).
 * Six posts, portrait tiles like the static reels preview it replaces.
 */
export const InstagramPostGrid: React.FC<{ posts: BeholdPost[] }> = ({ posts }) => (
  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
    {posts.slice(0, 6).map((post) => {
      const caption = post.prunedCaption?.trim();
      return (
        <a
          key={post.id}
          href={post.permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative rounded-xl overflow-hidden border border-[#f7f0e4]/25 shadow-md block transition-transform duration-200 hover:-translate-y-0.5 no-underline"
          style={{
            aspectRatio: '4 / 5',
            backgroundColor: postPlaceholderColor(post) || 'rgba(0,0,0,0.25)',
          }}
          aria-label={caption ? `Open Instagram post: ${caption}` : 'Open Instagram post'}
        >
          <img
            src={postThumbnail(post)}
            alt={postAlt(post)}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {isVideoPost(post) && <PlayBadge />}
          {caption && (
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/35 to-transparent px-2 pt-5 pb-1.5 text-[10px] sm:text-[10.5px] font-semibold leading-snug text-white truncate pointer-events-none">
              {caption}
            </span>
          )}
        </a>
      );
    })}
  </div>
);

/** Subtle loading placeholders, same geometry as the grid — no layout shift. */
export const InstagramPostGridSkeleton: React.FC = () => (
  <div className="grid grid-cols-3 gap-2.5 sm:gap-3" aria-hidden="true">
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="rounded-xl border border-[#f7f0e4]/20 bg-black/20 animate-pulse"
        style={{ aspectRatio: '4 / 5' }}
      />
    ))}
  </div>
);

/**
 * Small latest-posts strip for the About content-creation card.
 * Portrait 4/5 tiles capped in width so the whole card fits its
 * fixed-height sheet on desktop (the old full-width square tiles
 * overflowed the card and cropped the 9:16 reels hard).
 * Only rendered when feed data exists.
 */
export const InstagramPostStrip: React.FC<{ posts: BeholdPost[]; lang?: string }> = ({
  posts,
  lang,
}) => (
  <div className="mt-2.5">
    <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#f7f0e4]/70 m-0 mb-1">
      {lang === 'fr' ? 'dernières publications' : 'latest on instagram'}
    </p>
    <div className="grid grid-cols-3 gap-2 max-w-[372px]">
      {posts.slice(0, 3).map((post) => {
        const caption = post.prunedCaption?.trim();
        return (
          <a
            key={post.id}
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-lg overflow-hidden border border-[#f7f0e4]/25 block transition-transform duration-200 hover:-translate-y-0.5 no-underline"
            style={{
              aspectRatio: '4 / 5',
              backgroundColor: postPlaceholderColor(post) || 'rgba(0,0,0,0.25)',
            }}
            aria-label={caption ? `Open Instagram post: ${caption}` : 'Open Instagram post'}
          >
            <img
              src={postThumbnail(post)}
              alt={postAlt(post)}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            {isVideoPost(post) && <PlayBadge />}
            {caption && (
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/35 to-transparent px-1.5 pt-4 pb-1 text-[9.5px] font-semibold leading-snug text-white truncate pointer-events-none">
                {caption}
              </span>
            )}
          </a>
        );
      })}
    </div>
  </div>
);

/** Same geometry as the strip while the feed loads — no layout shift. */
export const InstagramPostStripSkeleton: React.FC<{ lang?: string }> = ({ lang }) => (
  <div className="mt-3" aria-hidden="true">
    <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#f7f0e4]/70 m-0 mb-1">
      {lang === 'fr' ? 'dernières publications' : 'latest on instagram'}
    </p>
    <div className="grid grid-cols-3 gap-2 max-w-[372px]">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-[#f7f0e4]/20 bg-black/20 animate-pulse"
          style={{ aspectRatio: '4 / 5' }}
        />
      ))}
    </div>
  </div>
);
