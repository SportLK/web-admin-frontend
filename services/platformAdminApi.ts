import { apiRequest } from '@/lib/api';

export interface PlatformOverviewResponse {
  matches: {
    total: number;
    byStatus: {
      SCHEDULED: number;
      LIVE: number;
      COMPLETED: number;
      ABANDONED: number;
      POSTPONED: number;
    };
  };
  venues: {
    total: number;
    active: number;
  };
  teams: {
    activeTotal: number;
  };
  tournaments: {
    total: number;
    active?: number;
  };
  users: {
    total: number;
    managers: number;
    organizers: number;
  };
  growth?: {
    usersPct: number;
    teamsPct: number;
    tournamentsPct: number;
    matchesPct: number;
  };
  needsAttention?: {
    pendingApplications: number;
    openReports: number;
    openTournamentReports?: number;
    liveOrAwaitingMatches: number;
  };
  dailyActivity?: Array<{
    date: string;
    day: string;
    players: number;
    teams: number;
  }>;
  generatedAt: string;
}

/** What `/users/me` returns. It has `roles` but none of the raw role flags. */
export interface OwnProfile {
  id: string;
  email: string;
  fullName: string;
  displayName?: string;
  roles: string[];
}

export interface PlatformUser {
  id: string;
  email: string;
  fullName: string;
  displayName?: string;
  city?: string | null;
  bio?: string | null;
  phoneNumber?: string | null;
  baseRole: 'PLAYER' | 'ADMIN';
  isTeamManager: boolean;
  isTournamentOrganizer: boolean;
  activeWorkspace: 'PLAYER' | 'TEAM_MANAGER' | 'TOURNAMENT_ORGANIZER' | 'ADMIN';
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  status: 'active' | 'suspended' | 'disabled';
  roles: string[];
  sports?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface AdminCommunityPost {
  id: string;
  authorId: string;
  authorName?: string | null;
  communityId?: string | null;
  sport?: string | null;
  headline: string;
  body: string;
  status: 'visible' | 'hidden';
  likesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface PlatformReport {
  id: string;
  reporterId: string;
  targetType: 'user' | 'post' | 'community';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  moderatorId?: string | null;
  moderatorNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  body: string;
  kind: string;
  recipientCount: number;
  readCount: number;
  audience: string;
  status: string;
  createdAt: string;
}

export const platformAdminApi = {
  getOverview: (): Promise<PlatformOverviewResponse> =>
    apiRequest<PlatformOverviewResponse>('/statistics/overview', { cache: 'no-store' }),

  getUsers: (): Promise<PlatformUser[]> =>
    apiRequest<PlatformUser[]>('/users', { cache: 'no-store' }),

  getMe: (): Promise<OwnProfile> =>
    apiRequest<OwnProfile>('/users/me', { cache: 'no-store' }),

  updateMe: (dto: { displayName?: string; city?: string; bio?: string }): Promise<OwnProfile> =>
    apiRequest<OwnProfile>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  updateUserStatus: (id: string, status: 'active' | 'suspended' | 'disabled'): Promise<PlatformUser> =>
    apiRequest<PlatformUser>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getCommunityPosts: (): Promise<AdminCommunityPost[]> =>
    apiRequest<AdminCommunityPost[]>('/community/posts', { cache: 'no-store' }),

  moderateCommunityPost: (id: string, status: 'visible' | 'hidden'): Promise<AdminCommunityPost> =>
    apiRequest<AdminCommunityPost>(`/community/posts/${id}/moderation`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getPlatformReports: (): Promise<PlatformReport[]> =>
    apiRequest<PlatformReport[]>('/reports', { cache: 'no-store' }),

  updatePlatformReport: (
    id: string,
    dto: { status: 'reviewing' | 'resolved' | 'dismissed'; moderatorNote?: string },
  ): Promise<PlatformReport> =>
    apiRequest<PlatformReport>(`/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  getAdminNotifications: (): Promise<AdminNotificationItem[]> =>
    apiRequest<AdminNotificationItem[]>('/notifications/admin/all', { cache: 'no-store' }),

  broadcastNotification: (dto: {
    title: string;
    body: string;
    audience: 'ALL' | 'PLAYERS' | 'MANAGERS' | 'ORGANIZERS';
    kind?: string;
  }): Promise<{ sentCount: number; audience: string; title: string; message?: string }> =>
    apiRequest('/notifications/admin/broadcast', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),
};
