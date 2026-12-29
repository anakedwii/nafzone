"use client";

import { useState } from "react";
import {
  Activity,
  Database,
  Flame,
  Gauge,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import type { BenchmarkResult, LabData, UserDoc } from "@/types/nafzone";

export function LabNoSQLView({
  labData,
  activeUser,
  users,
  onRefresh,
}: {
  labData: LabData | null;
  activeUser: UserDoc | null;
  users: UserDoc[];
  onRefresh: () => Promise<void>;
}) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionLog, setActionLog] = useState<string>("");
  const [benchmark, setBenchmark] = useState<BenchmarkResult | null>(null);

  const runAction = async (action: "seed" | "delete-spam" | "benchmark") => {
    setBusyAction(action);
    setActionLog("");
    try {
      const res = await fetch("/api/lab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, userId: activeUser?._id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjalankan aksi");

      if (action === "benchmark") {
        setBenchmark(data.benchmark);
        setActionLog(
          `Benchmark selesai! Dokumen dipindai turun dari ${data.benchmark.beforeIndex.totalDocsExamined} (COLLSCAN) menjadi ${data.benchmark.afterIndex.totalDocsExamined} (IXSCAN).`
        );
      } else if (action === "delete-spam") {
        setActionLog(
          `Hapus massal selesai: ${data.deletedPosts} post (#spam/#judol) dan ${data.deletedComments} komentar terkait telah dihapus.`
        );
      } else if (action === "seed") {
        setActionLog(
          `Seeding ulang berhasil: ${data.counts.users} users, ${data.counts.posts} posts, ${data.counts.comments} comments, ${data.counts.follows} follows, ${data.counts.notifications} notifications.`
        );
      }
      await onRefresh();
    } catch (err) {
      setActionLog(`Error: ${err instanceof Error ? err.message : "Gagal"}`);
    } finally {
      setBusyAction(null);
    }
  };

  const testAcidRollback = async () => {
    if (!activeUser || users.length < 2) return;
    const target = users.find((u) => u._id !== activeUser._id);
    if (!target) return;
    setBusyAction("rollback");
    setActionLog("");
    try {
      const res = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          followerId: activeUser._id,
          followingId: target._id,
          simulateError: true,
        }),
      });
      const data = await res.json();
      setActionLog(
        data.rolledBack
          ? `ACID Rollback terverifikasi! Error disimulasikan sebelum insert notifikasi -> seluruh perubahan di follows & users dibatalkan otomatis.`
          : data.error || "Selesai uji transaksi."
      );
      await onRefresh();
    } catch (err) {
      setActionLog(`Error: ${err instanceof Error ? err.message : "Gagal"}`);
    } finally {
      setBusyAction(null);
    }
  };

  if (!labData) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
        Memuat metrik MongoDB &amp; Railway Bucket...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-widest text-[var(--accent-primary)] uppercase">
          Tugas Besar Basis Data NoSQL · MongoDB + Railway
        </p>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          Lab Analitik &amp; Keandalan Database
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Pantau 5 collection utama, uji ACID Transaction, jalankan 4 Aggregation Pipeline, hapus massal #spam/#judol, dan ukur performa .explain(&quot;executionStats&quot;).
        </p>
      </div>

      {/* 5 Collection Counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "users", value: labData.counts.users, sub: "min 20" },
          { label: "posts", value: labData.counts.posts, sub: "min 50" },
          { label: "comments", value: labData.counts.comments, sub: "min 150" },
          { label: "follows", value: labData.counts.follows, sub: "min 100" },
          { label: "notifications", value: labData.counts.notifications, sub: "TTL 30d" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <p className="font-mono text-xs text-[var(--accent-link)]">{item.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              {item.value}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Interactive Operations */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Uji Manipulasi Data &amp; Benchmark Langsung
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => runAction("benchmark")}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <Gauge className="h-4 w-4" />
            {busyAction === "benchmark"
              ? "Mengukur..."
              : 'Jalankan .explain("executionStats")'}
          </button>

          <button
            onClick={testAcidRollback}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] disabled:opacity-60"
          >
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            Uji ACID Rollback Follow
          </button>

          <button
            onClick={() => runAction("delete-spam")}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/20 disabled:opacity-60 dark:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            Hapus Massal #spam / #judol ({labData.counts.spamPosts})
          </button>

          <button
            onClick={() => runAction("seed")}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" />
            Reset &amp; Seed Ulang
          </button>
        </div>

        {actionLog && (
          <div className="mt-4 rounded-xl bg-[var(--bg-selected)] px-4 py-3 text-xs font-medium text-[var(--accent-link)]">
            {actionLog}
          </div>
        )}

        {benchmark && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                SEBELUM INDEX (COLLSCAN)
              </p>
              <div className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                <p>
                  Stage: <code className="font-mono">{benchmark.beforeIndex.stages.join(" → ")}</code>
                </p>
                <p>
                  Docs Examined: <strong>{benchmark.beforeIndex.totalDocsExamined}</strong>
                </p>
                <p>
                  Keys Examined: <strong>{benchmark.beforeIndex.totalKeysExamined}</strong>
                </p>
                <p>
                  Execution Time: <strong>{benchmark.beforeIndex.executionTimeMillis} ms</strong>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-selected)]/60 p-4">
              <p className="text-xs font-bold text-[var(--accent-link)]">
                SESUDAH INDEX (IXSCAN · authorId + createdAt)
              </p>
              <div className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                <p>
                  Stage: <code className="font-mono">{benchmark.afterIndex.stages.slice(0, 4).join(" → ")}</code>
                </p>
                <p>
                  Docs Examined: <strong>{benchmark.afterIndex.totalDocsExamined}</strong>
                </p>
                <p>
                  Keys Examined: <strong>{benchmark.afterIndex.totalKeysExamined}</strong>
                </p>
                <p>
                  Execution Time: <strong>{benchmark.afterIndex.executionTimeMillis} ms</strong>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Aggregation Pipelines Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Pipeline 1: Trending Hashtags */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Pipeline 1 · Top 5 Tagar Trending (24 Jam)
            </h3>
          </div>
          <div className="space-y-2.5">
            {labData.pipelines.trendingHashtags.map((t, idx) => (
              <div
                key={t.hashtag}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-selected)] font-bold text-[var(--accent-link)]">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {t.hashtag}
                  </span>
                </div>
                <span className="text-[var(--text-muted)]">
                  {t.postCount} post · skor {t.trendScore}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pipeline 3: Top Creators */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Pipeline 3 · Top 5 Kreator Interaksi Tertinggi
            </h3>
          </div>
          <div className="space-y-2.5">
            {labData.pipelines.topCreators.map((c) => (
              <div
                key={c.userId}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={c.avatarUrl}
                    alt={c.username}
                    className="h-7 w-7 rounded-full border border-[var(--border-subtle)]"
                  />
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {c.username}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {c.totalLikes} suka · {c.totalComments} komen · {c.totalShares} share
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-[var(--bg-selected)] px-2 py-1 font-bold text-[var(--accent-link)]">
                  {c.engagementPoints} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pipeline 4: Most Posts */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Pipeline 4 · Pencarian Unggahan Terbanyak
            </h3>
          </div>
          <p className="mb-2 text-[11px] font-semibold text-[var(--text-muted)] uppercase">
            Berdasarkan Kota (Nusantara)
          </p>
          <div className="space-y-2">
            {labData.pipelines.mostPosts.byCity.map((city) => (
              <div
                key={city.city}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[var(--text-primary)]">
                  {city.city}
                </span>
                <span className="text-[var(--text-muted)]">
                  {city.postCount} unggahan · {city.totalLikes} suka
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Railway Bucket & TTL Index Status */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Railway Bucket &amp; TTL Index Status
            </h3>
          </div>
          <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
            <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
              <p className="font-semibold text-[var(--text-primary)]">
                Object Storage: {labData.bucket.bucket}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Status: {labData.bucket.configured ? "Terhubung (S3 Active)" : "Mode Lokal (Fallback)"} · Region: {labData.bucket.region}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Activity className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                TTL Index Notifications
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--accent-link)]">
                idx_notifications_ttl_30d · expireAfterSeconds: 2592000 (30 hari)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
