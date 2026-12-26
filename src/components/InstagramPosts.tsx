import React from 'react';
import {
  BeholdFeed,
  BeholdPost,
  BeholdStatus,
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

const InstagramGlyph: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="17.6" cy="6.4" r="1.4" />
  </svg>
);

interface MiniInstagramAccountProps {
  feed: BeholdFeed | null;
  status: BeholdStatus;
  /** Latest posts to show in the profile grid (6 folder / 3 About). */
  postCount: number;
  lang?: string;
  /** Tighter header/grid for the About card so it fits its sheet. */
  compact?: boolean;
  /** Rendered in the grid area if the feed fetch fails. */
  fallbackGrid?: React.ReactNode;
}

/**
 * A proper mini Instagram account — profile header (live picture,
 * username, followers/following, exact bio, website, Follow
 * button) over a profile-style posts grid — in the site's paper /
 * sticker language. Every value comes from the live Behold feed
 * at runtime; static values are fetch-failure fallback only.
 * Used in both the Content Creation folder and the About page.
 */
export const MiniInstagramAccount: React.FC<MiniInstagramAccountProps> = ({
  feed,
  status,
  postCount,
  lang,
  compact = false,
  fallbackGrid,
}) => {
  const username = instagramUsername(feed);
  const profileUrl = instagramProfileUrl(feed);
  const followers = formatFollowers(feed?.followersCount) || '26.4K';
  const following = feed?.followsCount ?? 174;
  const bio = feed?.biography?.trim() || 'art & design ⭐️\n📍bangalore';
  const website = feed?.website?.trim() || 'https://linktr.ee/sakitopia';
  const websiteLabel = website.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const posts = feed?.posts.slice(0, postCount) ?? [];

  return (
    <div
      data-mini-instagram
      className="w-full rounded-2xl border-2 border-[#171717] bg-[#fffaf0] text-[#171717] shadow-[4px_4px_0_#171717] overflow-hidden text-left"
      style={{ fontFamily: "'Bricolage Grotesque', system-ui, sans-serif" }}
    >
      {/* Profile header */}
      <div className={compact ? 'px-4 pt-3.5 pb-3' : 'px-5 pt-4 pb-3.5'}>
        <div className="flex items-center gap-3.5">
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full p-[3px] transition-transform duration-200 hover:scale-105"
            style={{
              background: 'conic-gradient(from 210deg, #EC7448, #FF4D80, #E9F072, #EC7448)',
            }}
            aria-label={`@${username} on Instagram`}
          >
            <img
              src={feed?.profilePictureUrl || '/assets/img/insta/avatar.png'}
              alt={`Sakina (@${username}) Instagram profile photo`}
              className={`${compact ? 'h-14 w-14' : 'h-16 w-16 sm:h-[72px] sm:w-[72px]'} rounded-full border-2 border-[#fffaf0] object-cover block`}
              loading="lazy"
            />
          </a>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate text-[16px] sm:text-[17px] font-extrabold tracking-[-0.01em] text-[#171717] no-underline hover:underline"
              >
                @{username}
              </a>
              <span className="text-[#EC7448] shrink-0">
                <InstagramGlyph size={16} />
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-[12.5px] text-[#171717]/75">
              <span>
                <strong className="text-[14px] font-extrabold text-[#171717]">{followers}</strong>{' '}
                {lang === 'fr' ? 'abonnés' : 'followers'}
              </span>
              <span>
                <strong className="text-[14px] font-extrabold text-[#171717]">{following}</strong>{' '}
                {lang === 'fr' ? 'abonnements' : 'following'}
              </span>
            </div>
          </div>

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center rounded-full border-2 border-[#171717] bg-[#EC7448] px-4 py-1.5 text-[12.5px] font-extrabold text-white no-underline shadow-[2px_2px_0_#171717] transition-transform duration-200 hover:-translate-y-0.5"
          >
            {lang === 'fr' ? 'Suivre' : 'Follow'}
          </a>
        </div>

        {/* Bio, exactly as on Instagram */}
        <p className="m-0 mt-2.5 whitespace-pre-line text-[13px] font-medium leading-snug text-[#171717]/90">
          {bio}
        </p>
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 inline-block text-[12.5px] font-bold text-[#c2410c] no-underline hover:underline"
        >
          {websiteLabel}
        </a>
      </div>

      {/* Grid tab row */}
      <div className="flex items-center justify-between border-t border-[#171717]/10 px-4 py-1.5">
        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#171717]/60">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          {lang === 'fr' ? 'dernières publications' : 'latest on instagram'}
        </span>
        <a
          href={`${profileUrl}reels/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#171717]/60 no-underline hover:text-[#171717] hover:underline"
        >
          {lang === 'fr' ? 'tout voir ↗' : 'see all ↗'}
        </a>
      </div>

      {/* Profile posts grid */}
      {posts.length > 0 ? (
        <div className="grid grid-cols-3 gap-[3px] bg-[#171717]/10">
          {posts.map((post) => {
            const caption = post.prunedCaption?.trim();
            return (
              <a
                key={post.id}
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block overflow-hidden no-underline"
                style={{
                  aspectRatio: '1 / 1',
                  backgroundColor: postPlaceholderColor(post) || 'rgba(23,23,23,0.12)',
                }}
                aria-label={caption ? `Open Instagram post: ${caption}` : 'Open Instagram post'}
              >
                <img
                  src={postThumbnail(post)}
                  alt={postAlt(post)}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
                {isVideoPost(post) && <PlayBadge />}
                {caption && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 via-black/35 to-transparent px-2 pt-5 pb-1.5 text-[10px] font-semibold leading-snug text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    {caption}
                  </span>
                )}
              </a>
            );
          })}
        </div>
      ) : status === 'loading' || status === 'idle' ? (
        <div className="grid grid-cols-3 gap-[3px] bg-[#171717]/10" aria-hidden="true">
          {Array.from({ length: postCount }).map((_, i) => (
            <div key={i} className="animate-pulse bg-[#171717]/15" style={{ aspectRatio: '1 / 1' }} />
          ))}
        </div>
      ) : (
        fallbackGrid ?? (
          <div className="grid grid-cols-3 gap-[3px] bg-[#171717]/10">
            {Array.from({ length: postCount }).map((_, i) => (
              <a
                key={i}
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative block overflow-hidden"
                style={{ aspectRatio: '1 / 1' }}
                aria-label={`@${username} on Instagram`}
              >
                <img
                  src="/assets/img/insta/reels-preview.jpg"
                  alt=""
                  className="absolute top-0 h-full max-w-none object-cover"
                  style={{ width: '300%', left: `${-(i % 3) * 100}%` }}
                  loading="lazy"
                />
              </a>
            ))}
          </div>
        )
      )}
    </div>
  );
};
