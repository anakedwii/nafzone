export interface UserDoc {
  _id: string;
  username: string;
  displayName: string;
  email: string;
  bio: string;
  website?: string;
  avatarUrl: string;
  location: string;
  isVerified: boolean;
  stats: {
    followersCount: number;
    followingCount: number;
    postsCount: number;
  };
  savedPostIds?: string[];
  createdAt: string;
}

export interface StoryDoc {
  _id: string;
  authorId: string;
  authorSnapshot: {
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  caption: string;
  mediaUrl: string;
  location: string;
  createdAt: string;
}

export interface MessageDoc {
  _id: string;
  senderId: string;
  receiverId: string;
  text: string;
  isRead: boolean;
  createdAt: string;
}

export interface ConversationItem {
  peerId: string;
  lastMessage: string;
  lastAt: string;
  unreadCount: number;
  peer: UserDoc;
}

export interface HighlightItem {
  id: string;
  mediaUrl: string;
  caption: string;
  location: string;
  createdAt: string;
}

export interface HighlightDoc {
  _id: string;
  userId: string;
  title: string;
  coverUrl: string;
  items: HighlightItem[];
  createdAt: string;
}

export interface ReelComment {
  id: string;
  username: string;
  avatarUrl: string;
  text: string;
  createdAt: string;
}

export interface ReelDoc {
  _id: string;
  authorId: string;
  authorSnapshot: {
    username: string;
    displayName: string;
    avatarUrl: string;
    isVerified: boolean;
  };
  videoUrl: string;
  posterUrl: string;
  caption: string;
  audioName: string;
  location: string;
  stats: {
    likesCount: number;
    commentsCount: number;
    sharesCount: number;
  };
  comments: ReelComment[];
  createdAt: string;
}

export interface EmbeddedComment {
  commentId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  text: string;
  createdAt: string;
}

export interface PostDoc {
  _id: string;
  authorId: string;
  authorSnapshot: {
    username: string;
    displayName: string;
    avatarUrl: string;
    isVerified: boolean;
  };
  caption: string;
  mediaUrl: string;
  mediaKey: string | null;
  hashtags: string[];
  location: {
    name: string;
    city: string;
    geo: {
      type: "Point";
      coordinates: [number, number];
    };
  };
  stats: {
    likesCount: number;
    commentsCount: number;
    sharesCount: number;
  };
  recentComments: EmbeddedComment[];
  createdAt: string;
}

export interface FullCommentDoc {
  _id: string;
  postId: string;
  userId: string;
  authorSnapshot: {
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  text: string;
  likesCount: number;
  createdAt: string;
}

export interface NotificationDoc {
  _id: string;
  recipientId: string;
  actorId: string;
  actorSnapshot: {
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  type: "follow" | "like" | "comment" | "share";
  postId: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface LabData {
  counts: {
    users: number;
    posts: number;
    comments: number;
    follows: number;
    notifications: number;
    spamPosts: number;
  };
  pipelines: {
    trendingHashtags: Array<{
      hashtag: string;
      postCount: number;
      totalLikes: number;
      totalComments: number;
      totalShares: number;
      trendScore: number;
    }>;
    topCreators: Array<{
      userId: string;
      username: string;
      displayName: string;
      avatarUrl: string;
      location: string;
      followersCount: number;
      totalPosts: number;
      totalLikes: number;
      totalComments: number;
      totalShares: number;
      engagementPoints: number;
    }>;
    mostPosts: {
      byCreator: Array<{
        userId: string;
        username: string;
        displayName: string;
        avatarUrl: string;
        postCount: number;
        totalLikes: number;
      }>;
      byCity: Array<{
        city: string;
        postCount: number;
        totalLikes: number;
      }>;
    };
  };
  indexes: {
    posts: Array<{ name: string; key: Record<string, unknown> }>;
    notifications: Array<{ name: string; key: Record<string, unknown>; expireAfterSeconds?: number }>;
  };
  bucket: {
    configured: boolean;
    endpoint: string;
    bucket: string;
    region: string;
    objects: Array<{ key?: string; size?: number; lastModified?: string }>;
  };
}

export interface BenchmarkResult {
  followingCount: number;
  beforeIndex: {
    nReturned: number;
    executionTimeMillis: number;
    totalKeysExamined: number;
    totalDocsExamined: number;
    stages: string[];
  };
  afterIndex: {
    nReturned: number;
    executionTimeMillis: number;
    totalKeysExamined: number;
    totalDocsExamined: number;
    stages: string[];
  };
}
