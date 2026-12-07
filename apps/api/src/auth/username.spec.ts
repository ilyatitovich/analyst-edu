import { describe, expect, it, vi } from 'vitest';
import {
  generateUniqueUsername,
  isReservedUsername,
  isValidUsername,
  slugifyUsername,
} from './username.js';

describe('slugifyUsername', () => {
  it('lowercases and strips invalid characters', () => {
    expect(slugifyUsername('Jon_Doe!')).toBe('jon-doe');
    expect(slugifyUsername('  Hello World  ')).toBe('hello-world');
  });

  it('falls back for short or reserved seeds', () => {
    expect(slugifyUsername('a')).toBe('user');
    expect(slugifyUsername('admin')).toBe('user');
    expect(slugifyUsername('---')).toBe('user');
  });
});

describe('isValidUsername / reserved', () => {
  it('accepts valid handles', () => {
    expect(isValidUsername('jon-doe')).toBe(true);
    expect(isValidUsername('abc')).toBe(true);
  });

  it('rejects reserved and invalid', () => {
    expect(isReservedUsername('me')).toBe(true);
    expect(isValidUsername('me')).toBe(false);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('Bad_Name')).toBe(false);
  });
});

describe('generateUniqueUsername', () => {
  it('returns base when free', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    };
    await expect(generateUniqueUsername(prisma, 'alice')).resolves.toBe(
      'alice',
    );
  });

  it('appends numeric suffix on collision', async () => {
    const prisma = {
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: '1' })
          .mockResolvedValueOnce({ id: '2' })
          .mockResolvedValueOnce(null),
      },
    };
    await expect(generateUniqueUsername(prisma, 'alice')).resolves.toBe(
      'alice-3',
    );
  });
});
