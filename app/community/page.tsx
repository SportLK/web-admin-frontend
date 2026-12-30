'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/AdminShell';
import { LoadError } from '@/components/LoadError';
import { useResource } from '@/lib/use-resource';
import { AdminCommunityPost, platformAdminApi } from '@/services/platformAdminApi';
import { Heart, MessageCircle, MoreHorizontal } from 'lucide-react';

interface CommunityData {
  posts: AdminCommunityPost[];
  openReportsCount: number;
  loadedAt: number;
}

async function loadCommunity(): Promise<CommunityData> {
  const [posts, reports] = await Promise.all([
    platformAdminApi.getCommunityPosts(),
    platformAdminApi.getPlatformReports(),
  ]);
  return {
    posts,
    openReportsCount: reports.filter((r) => r.status === 'open' || r.status === 'reviewing').length,
    loadedAt: Date.now(),
  };
}

const EMPTY: CommunityData = { posts: [], openReportsCount: 0, loadedAt: 0 };

export default function CommunityPage() {
  const { data, error, loading, reload, setData } = useResource(loadCommunity, EMPTY);
  const { posts, openReportsCount, loadedAt } = data;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleModerate = async (post: AdminCommunityPost, nextStatus: 'visible' | 'hidden') => {
    setOpenMenuId(null);
    try {
      await platformAdminApi.moderateCommunityPost(post.id, nextStatus);
      setData((current) => ({
        ...current,
        posts: current.posts.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p)),
      }));
      showToast(nextStatus === 'hidden' ? 'Post hidden from community feed' : 'Post restored to feed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Moderation failed');
    }
  };

  const visibleCount = posts.filter((p) => p.status !== 'hidden').length;
  const hiddenCount = posts.filter((p) => p.status === 'hidden').length;

  const formatTimeAgo = (iso: string) => {
    const diffMin = Math.max(1, Math.floor((loadedAt - new Date(iso).getTime()) / 60000));
    if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getInitials = (name?: string | null) =>
    (name || 'SP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

  return (
    <AdminShell breadcrumbs={[{ label: 'Community' }]}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Community moderation
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Review posts and keep conversations constructive.
        </p>
      </div>

      <LoadError message={error} onRetry={reload} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left: Recent Community Posts */}
        <div className="lg:col-span-2 rounded-xl border border-[#EAEDF1] bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Recent community posts</h2>

          {loading ? (
            <p className="text-xs text-[#64748B] py-8 text-center">Loading community posts…</p>
          ) : error && posts.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">Posts could not be loaded.</p>
          ) : posts.length === 0 ? (
            <div className="rounded-lg border border-[#EAEDF1] p-8 text-center">
              <p className="text-xs font-semibold text-[#0F172A]">No community posts yet</p>
              <p className="text-xs text-[#64748B] mt-1">
                Athlete updates posted in the mobile app will appear here for moderation.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => {
                const author = post.authorName || `Member ${String(post.authorId).slice(0, 6)}`;
                const isHidden = post.status === 'hidden';
                return (
                  <div
                    key={post.id}
                    className={`rounded-xl border p-4 relative ${
                      isHidden ? 'border-amber-200 bg-amber-50/30' : 'border-[#EAEDF1] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#E9EEF5] text-[#334155] font-semibold text-xs flex items-center justify-center shrink-0">
                          {getInitials(author)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-[#0F172A]">{author}</p>
                            {isHidden && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                Hidden
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5">
                            {formatTimeAgo(post.createdAt)}
                            {post.sport ? ` · ${post.sport}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === post.id ? null : post.id)}
                          className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F3F5F8]"
                          aria-label="Moderation options"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {openMenuId === post.id && (
                          <div className="absolute right-0 mt-1 w-36 rounded-lg border border-[#EAEDF1] bg-white py-1 shadow-lg z-20 text-xs">
                            {isHidden ? (
                              <button
                                type="button"
                                onClick={() => handleModerate(post, 'visible')}
                                className="w-full px-3 py-1.5 text-left text-[#0F172A] hover:bg-[#F8FAFC]"
                              >
                                Restore post
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleModerate(post, 'hidden')}
                                className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50"
                              >
                                Hide post
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {post.headline && (
                      <p className="text-xs font-bold text-[#0F172A] mt-3">{post.headline}</p>
                    )}
                    <p className="text-xs text-[#334155] leading-relaxed mt-1.5 whitespace-pre-wrap">
                      {post.body}
                    </p>

                    <div className="mt-4 grid grid-cols-2 border border-[#EEF1F5] rounded-lg divide-x divide-[#EEF1F5] text-[11px] text-[#64748B]">
                      <div className="flex items-center justify-center gap-1.5 py-2">
                        <Heart className="w-3.5 h-3.5" />
                        <span>{post.likesCount || 0}</span>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 py-2">
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{post.commentsCount || 0} comments</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Link
            href="/reports"
            className="block w-full text-center rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] py-2.5 text-xs font-semibold text-[#0F172A] transition-colors"
          >
            Review reported content
          </Link>
        </div>

        {/* Right: Moderation Overview */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F172A]">Moderation overview</h2>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-[#F5F7F9] px-3 py-4 text-center">
              <div className="text-xl font-bold text-[#0F172A]">{openReportsCount}</div>
              <div className="text-[11px] text-[#64748B] mt-1">Open reports</div>
            </div>
            <div className="rounded-lg bg-[#F5F7F9] px-3 py-4 text-center">
              <div className="text-xl font-bold text-[#0F172A]">{visibleCount}</div>
              <div className="text-[11px] text-[#64748B] mt-1">Visible posts</div>
            </div>
            <div className="rounded-lg bg-[#F5F7F9] px-3 py-4 text-center">
              <div className="text-xl font-bold text-[#0F172A]">{hiddenCount}</div>
              <div className="text-[11px] text-[#64748B] mt-1">Removed</div>
            </div>
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            Inspect the report context before taking action. Decisions should include a reason.
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
