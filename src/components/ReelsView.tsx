"use client";

import { useState } from "react";
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { PostDoc } from "@/types/nafzone";

export function ReelsView({
  posts,
  savedIds,
  onLike,
  onShare,
  onBookmark,
  onOpenComments,
  onSelectProfile,
}: {
  posts: PostDoc[];
  savedIds: string[];
  onLike: (postId: string) => void;
  onShare: (postId: string) => void;
  onBookmark: (postId: string) => void;
  onOpenComments: (post: PostDoc) => void;
  onSelectProfile: (userId: string) => void;
}) {
  const [muted, setMuted] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
          Sorotan Visual Nusantara
        </p>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Reels</h1>
      </div>

      <div className="mx-auto max-w-[420px] space-y-6">
        {posts.slice(0, 10).map((post) => {
          const isSaved = savedIds.includes(post._id);
          return (
            <div
              key={post._id}
              className="relative aspect-[9/14] w-full overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-black shadow-lg"
            >
              <img
                src={post.mediaUrl}
                alt={post.caption}
                className="h-full w-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30" />

              {/* Top controls */}
              <div className="absolute inset-x-4 top-4 flex items-center justify-between text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
                  <Play className="h-3 w-3 fill-white" /> Reels
                </span>
                <button
                  onClick={() => setMuted((m) => !m)}
                  className="rounded-full bg-black/45 p-2 backdrop-blur-xs hover:bg-black/65"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              {/* Right action rail */}
              <div className="absolute right-3.5 bottom-20 flex flex-col items-center gap-4 text-white">
                <button
                  onClick={() => onLike(post._id)}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="rounded-full bg-black/40 p-2.5 backdrop-blur-xs hover:bg-rose-500/80">
                    <Heart className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-bold">{post.stats.likesCount}</span>
                </button>
                <button
                  onClick={() => onOpenComments(post)}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="rounded-full bg-black/40 p-2.5 backdrop-blur-xs hover:bg-[var(--accent-primary)]">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-bold">{post.stats.commentsCount}</span>
                </button>
                <button
                  onClick={() => onShare(post._id)}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="rounded-full bg-black/40 p-2.5 backdrop-blur-xs hover:bg-[var(--accent-primary)]">
                    <Send className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-bold">{post.stats.sharesCount}</span>
                </button>
                <button
                  onClick={() => onBookmark(post._id)}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="rounded-full bg-black/40 p-2.5 backdrop-blur-xs">
                    <Bookmark
                      className={`h-5 w-5 ${isSaved ? "fill-teal-400 text-teal-400" : ""}`}
                    />
                  </span>
                </button>
              </div>

              {/* Bottom author & caption */}
              <div className="absolute inset-x-4 bottom-4 pr-14 text-white">
                <button
                  onClick={() => onSelectProfile(post.authorId)}
                  className="mb-2 flex items-center gap-2.5 text-left"
                >
                  <img
                    src={post.authorSnapshot.avatarUrl}
                    alt={post.authorSnapshot.username}
                    className="h-9 w-9 rounded-full border-2 border-teal-400"
                  />
                  <div>
                    <p className="text-sm font-bold">@{post.authorSnapshot.username}</p>
                    <p className="flex items-center gap-1 text-[11px] text-white/80">
                      <MapPin className="h-3 w-3 text-teal-300" />
                      {post.location.name}
                    </p>
                  </div>
                </button>
                <p className="line-clamp-2 text-xs leading-relaxed text-white/95">
                  {post.caption}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
