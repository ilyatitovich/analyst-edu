import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  UpdateProfileRequestSchema,
  UsernameSchema,
  UserProfileSchema,
} from './profile.js';

describe('UsernameSchema', () => {
  it('accepts valid usernames', () => {
    assert.equal(UsernameSchema.parse('jon-doe'), 'jon-doe');
    assert.equal(UsernameSchema.parse('abc'), 'abc');
  });

  it('rejects invalid usernames', () => {
    assert.equal(UsernameSchema.safeParse('ab').success, false);
    assert.equal(UsernameSchema.safeParse('Bad_Name').success, false);
    assert.equal(UsernameSchema.safeParse('-leading').success, false);
  });
});

describe('UpdateProfileRequestSchema', () => {
  it('requires at least one field', () => {
    assert.equal(UpdateProfileRequestSchema.safeParse({}).success, false);
    assert.equal(
      UpdateProfileRequestSchema.safeParse({ isProfilePublic: false }).success,
      true,
    );
  });
});

describe('UserProfileSchema', () => {
  it('parses a minimal profile payload', () => {
    const parsed = UserProfileSchema.parse({
      user: {
        username: 'alice',
        displayName: 'Alice',
        avatarUrl: null,
        memberSince: '2026-01-01T00:00:00.000Z',
        isOwner: true,
        isProfilePublic: true,
      },
      rank: {
        name: 'Novice',
        xp: 0,
        currentMinXp: 0,
        nextName: 'Apprentice',
        nextMinXp: 100,
      },
      streak: { current: 0, longest: 0 },
      solvedByDifficulty: [
        { bucket: 'easy', solved: 0, total: 10 },
        { bucket: 'medium', solved: 0, total: 5 },
        { bucket: 'hard', solved: 0, total: 2 },
      ],
      solvedByKind: [],
      acceptanceRate: 0,
      languages: [],
      skills: [],
      topTags: [],
      activity: { days: [], activeDays: 0, totalSubmissions: 0 },
      recentSolves: [],
    });
    assert.equal(parsed.user.username, 'alice');
  });
});
