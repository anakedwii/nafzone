"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Plus, UploadCloud, X } from "lucide-react";
import type { StoryDoc, UserDoc } from "@/types/nafzone";

export function StoryModal({
  stories,
  initialIndex,
  createMode,
  activeUser,
  onClose,
  onCreated,
}: {
  stories: StoryDoc[];
  initialIndex: number | null;
  createMode: boolean;
  activeUser: UserDoc | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [idx, setIdx] = useState(initialIndex ?? 0);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState(activeUser?.location || "Bandung");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!createMode && initialIndex === null) return null;

  if (createMode) {
    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeUser || !caption.trim()) return;
      setSubmitting(true);
      try {
        const fd = new FormData();
        fd.append("authorId", activeUser._id);
        fd.append("caption", caption.trim());
        fd.append("location", location);
        if (file) fd.append("file", file);
        const res = await fetch("/api/stories", { method: "POST", body: fd });
        if (res.ok) {
          onCreated();
          onClose();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                Story · TTL 24 Jam
              </p>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">Buat Story Baru</h2>
            </div>
            <button onClick={onClose}>
              <X className="h-5 w-5 text-[var(--text-muted)]" />
            </button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center">
              <UploadCloud className="mb-1.5 h-6 w-6 text-[var(--accent-primary)]" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {file ? file.name : "Pilih foto story (upload ke Railway Bucket)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis cerita singkatmu hari ini..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokasi (contoh: Bandung)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none"
            />
            <button
              type="submit"
              disabled={submitting || !caption.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Membagikan..." : "Bagikan Story"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const current = stories[idx] || stories[0];
  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative aspect-[9/15] w-full max-w-[380px] overflow-hidden rounded-3xl bg-black shadow-2xl">
        <img
          src={current.mediaUrl}
          alt={current.caption}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50" />

        {/* Progress bars */}
        <div className="absolute inset-x-3 top-3 flex gap-1">
          {stories.slice(0, 8).map((s, i) => (
            <div key={s._id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className={`h-full bg-teal-400 transition-all ${
                  i <= idx ? "w-full" : "w-0"
                }`}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-4 top-7 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <img
              src={current.authorSnapshot.avatarUrl}
              alt={current.authorSnapshot.username}
              className="h-9 w-9 rounded-full border-2 border-teal-400"
            />
            <div>
              <p className="text-xs font-bold">@{current.authorSnapshot.username}</p>
              <p className="flex items-center gap-1 text-[10px] text-white/80">
                <MapPin className="h-2.5 w-2.5" /> {current.location}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-black/40 p-1.5 hover:bg-black/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation arrows */}
        {idx > 0 && (
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/70"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {idx < stories.length - 1 && (
          <button
            onClick={() => setIdx((i) => Math.min(stories.length - 1, i + 1))}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/70"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Caption */}
        <div className="absolute inset-x-4 bottom-5 rounded-2xl bg-black/45 p-3.5 text-white backdrop-blur-xs">
          <p className="text-xs leading-relaxed">{current.caption}</p>
        </div>
      </div>
    </div>
  );
}
