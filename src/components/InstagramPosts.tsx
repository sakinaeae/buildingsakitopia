import React from 'react';
import {
  BeholdPost,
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
 * Only rendered when feed data exists.
 */
export const InstagramPostStrip: React.FC<{ posts: BeholdPost[]; lang?: string }> = ({
  posts,
  lang,
}) => (
  <div className="mt-3.5">
    <p className="text-[10.5px] font-extrabold lowercase tracking-[0.12em] text-[#f7f0e4]/70 m-0 mb-2">
      {lang === 'fr' ? 'dernières publications' : 'latest on instagram'}
    </p>
    <div className="grid grid-cols-3 gap-2">
      {posts.slice(0, 3).map((post) => (
        <a
          key={post.id}
          href={post.permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative rounded-lg overflow-hidden border border-[#f7f0e4]/25 block transition-transform duration-200 hover:-translate-y-0.5 no-underline"
          style={{
            aspectRatio: '1 / 1',
            backgroundColor: postPlaceholderColor(post) || 'rgba(0,0,0,0.25)',
          }}
          aria-label={
            post.prunedCaption?.trim()
              ? `Open Instagram post: ${post.prunedCaption.trim()}`
              : 'Open Instagram post'
          }
        >
          <img
            src={postThumbnail(post)}
            alt={postAlt(post)}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {isVideoPost(post) && <PlayBadge />}
        </a>
      ))}
    </div>
  </div>
);
