export interface PublicUser {
  id: string;
  name: string;
  email: string;
  bio?: string;
  skills?: string[];
  avatarUrl?: string;
  role?: "user" | "admin";
  followersCount?: number;
  followingCount?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface AuthPayload {
  name?: string;
  email: string;
  password: string;
}

export interface PostPayload {
  content: string;
  tags?: string[];
}
