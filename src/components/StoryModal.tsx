"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { StoryDoc, UserDoc } from "@/types/nafzone";

const STORY_DURATION_MS = 5500;

export function StoryModal({
  viewingStories,
  isOwnStory,
  createMode,
  activeUser,
  onClose,
  onOpenCreate,
  onChanged,
}: {
  viewingStories: StoryDoc[];
  isOwnStory: boolean;
  createMode: boolean;
  activeUser: UserDoc | null;
  onClose: () => void;
  onOpenCreate: () => void;
  onChanged: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  // Swipe gesture state (Instagram-style drag to next/prev or swipe down to close)
  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Create story fields
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState(activeUser?.location || "Bandung");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setIdx(0);
    setProgress(0);
    setPaused(false);
    setDragOffset({ x: 0, y: 0 });
  }, [viewingStories]);

  // Smooth live progress bar (pauses while dragging or paused)
  useEffect(() => {
    if (createMode || viewingStories.length === 0 || paused || isDragging) return;
    const stepMs = 50;
    const increment = (stepMs / STORY_DURATION_MS) * 100;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          if (idx < viewingStories.length - 1) {
            setIdx((i) => i + 1);
            return 0;
          } else {
            onClose();
            return 100;
          }
        }
        return prev + increment;
      });
    }, stepMs);
    return () => clearInterval(interval);
  }, [idx, paused, isDragging, createMode, viewingStories.length, onClose]);

  useEffect(() => {
    setProgress(0);
  }, [idx]);

  // Keyboard shortcuts (ArrowLeft, ArrowRight, Escape)
  useEffect(() => {
    if (createMode || viewingStories.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        if (idx < viewingStories.length - 1) setIdx((i) => i + 1);
        else onClose();
      }
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createMode, viewingStories.length, idx, onClose]);

  if (!createMode && viewingStories.length === 0) return null;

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
          setCaption("");
          setFile(null);
          setPreview("");
          onChanged();
          onClose();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[var(--accent-primary)] uppercase">
                Story Kamu · TTL 24 Jam
              </p>
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                Buat Story Baru
              </h2>
            </div>
            <button onClick={onClose} aria-label="Tutup">
              <X className="h-5 w-5 text-[var(--text-muted)]" />
            </button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center transition hover:border-[var(--accent-primary)]">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview story"
                  className="max-h-56 rounded-xl object-cover"
                />
              ) : (
                <>
                  <UploadCloud className="mb-1.5 h-7 w-7 text-[var(--accent-primary)]" />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Pilih foto story (upload ke Railway Bucket)
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  setPreview(f ? URL.createObjectURL(f) : "");
                }}
                className="hidden"
              />
            </label>
            <input
              type="text"
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis cerita singkatmu hari ini..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokasi (contoh: Bandung)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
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

  const current = viewingStories[idx] || viewingStories[0];
  if (!current) return null;

  const goNext = () => {
    if (idx < viewingStories.length - 1) setIdx((i) => i + 1);
    else onClose();
  };

  const goPrev = () => {
    setIdx((i) => Math.max(0, i - 1));
  };

  const handleDeleteCurrent = async () => {
    const res = await fetch(`/api/stories?id=${current._id}`, { method: "DELETE" });
    if (res.ok) {
      onChanged();
      if (viewingStories.length <= 1) {
        onClose();
      } else {
        setIdx((i) => Math.max(0, i - 1));
      }
    }
  };

  // Pointer/Touch gesture handlers (works on mobile touch & desktop mouse drag!)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Abaikan jika klik pada tombol interaktif
    if ((e.target as HTMLElement).closest("button")) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    setDragOffset({ x: dx, y: Math.max(-40, dy) });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current) return;
    const start = pointerStartRef.current;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = Date.now() - start.time;

    pointerStartRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });

    // 1. Swipe Down untuk keluar (seperti Instagram)
    if (dy > 85 && Math.abs(dy) > Math.abs(dx)) {
      onClose();
      return;
    }

    // 2. Swipe Left -> Next Story (atau keluar di slide terakhir)
    if (dx < -55 && Math.abs(dx) > Math.abs(dy)) {
      goNext();
      return;
    }

    // 3. Swipe Right -> Previous Story
    if (dx > 55 && Math.abs(dx) > Math.abs(dy)) {
      goPrev();
      return;
    }

    // 4. Tap singkat (< 250ms & gerak < 12px): kiri = prev, kanan = next
    if (elapsed < 260 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.35) goPrev();
      else goNext();
    }
  };

  const backdropOpacity = Math.max(0.25, 0.92 - Math.max(0, dragOffset.y) / 380);
  const scale = Math.max(0.86, 1 - Math.max(0, dragOffset.y) / 1400);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 sm:backdrop-blur-sm"
      style={{ backgroundColor: `rgba(0, 0, 0, ${backdropOpacity})` }}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStartRef.current = null;
          setIsDragging(false);
          setDragOffset({ x: 0, y: 0 });
        }}
        style={{
          transform: `translate3d(${dragOffset.x * 0.45}px, ${Math.max(0, dragOffset.y)}px, 0) scale(${scale})`,
          transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          touchAction: "none",
        }}
        className="relative h-[100dvh] w-full select-none overflow-hidden bg-black shadow-2xl sm:h-[86vh] sm:max-h-[760px] sm:w-auto sm:aspect-[9/16] sm:rounded-3xl"
      >
        <img
          src={current.mediaUrl}
          alt={current.caption}
          draggable={false}
          className="pointer-events-none h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60" />

        {/* Live Animated Progress Bars */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
          {viewingStories.map((s, i) => (
            <div key={s._id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full bg-teal-400 transition-all duration-75"
                style={{
                  width: i < idx ? "100%" : i === idx ? `${progress}%` : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-4 top-7 z-20 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <img
              src={current.authorSnapshot.avatarUrl}
              alt={current.authorSnapshot.username}
              className="h-9 w-9 rounded-full border-2 border-teal-400 object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold">
                  {isOwnStory ? "Story kamu" : `@${current.authorSnapshot.username}`}
                </p>
                <span className="text-[10px] text-white/70">
                  ({idx + 1}/{viewingStories.length})
                </span>
              </div>
              <p className="flex items-center gap-1 text-[10px] text-white/80">
                <MapPin className="h-2.5 w-2.5" /> {current.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPaused((p) => !p)}
              className="rounded-full bg-black/45 p-1.5 hover:bg-black/75"
              aria-label={paused ? "Lanjutkan" : "Jeda"}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            {isOwnStory && (
              <>
                <button
                  onClick={onOpenCreate}
                  className="rounded-full bg-teal-500/80 p-1.5 hover:bg-teal-500"
                  title="Tambah Story baru"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  onClick={handleDeleteCurrent}
                  className="rounded-full bg-red-500/75 p-1.5 hover:bg-red-500"
                  title="Hapus Story ini"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="rounded-full bg-black/45 p-1.5 hover:bg-black/75"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Desktop arrows */}
        {idx > 0 && (
          <button
            onClick={goPrev}
            className="absolute top-1/2 left-2.5 z-20 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75 sm:block"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {idx < viewingStories.length - 1 && (
          <button
            onClick={goNext}
            className="absolute top-1/2 right-2.5 z-20 hidden -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75 sm:block"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Caption & Gesture Hint */}
        <div className="absolute inset-x-4 bottom-5 z-20 space-y-2">
          <div className="rounded-2xl bg-black/50 p-3.5 text-white backdrop-blur-xs">
            <p className="text-xs leading-relaxed">{current.caption}</p>
          </div>
          <p className="text-center text-[10px] text-white/60">
            Geser kiri/kanan untuk lanjut · Geser ke bawah untuk keluar
          </p>
        </div>
      </div>
    </div>
  );
}
