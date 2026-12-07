export interface AuthUser {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  xp: number;
  rank: string;
  streakDays: number;
}

export interface JwtPayload {
  sub: string;
  email: string | null;
}
