import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { rankForXp } from './rank.js';

type RewardTask = {
  id: string;
  difficulty: number;
  kind: string;
  skillId: string;
  skill: {
    id: string;
    masteryKataCount: number;
    hardDifficultyMin: number;
  };
};

/**
 * Transactional-ish first-pass rewards (XP, streak, skill mastery).
 * First-solve uniqueness lives in UserTaskSolve (claimed by ProgressService).
 */
@Injectable()
export class RewardsService {
  constructor(private readonly prisma: PrismaService) {}

  async applyPassRewards(
    userId: string,
    task: RewardTask,
    xpAwarded: number,
  ): Promise<boolean> {
    await this.touchStreak(userId);

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: xpAwarded } },
    });
    const rank = rankForXp(user.xp);
    if (rank !== user.rank) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { rank },
      });
    }

    if (task.kind !== 'kata' && task.kind !== 'quiz') {
      return false;
    }

    const isHard = task.difficulty >= task.skill.hardDifficultyMin;
    const progress = await this.prisma.userSkillProgress.upsert({
      where: {
        userId_skillId: { userId, skillId: task.skillId },
      },
      create: {
        userId,
        skillId: task.skillId,
        solvedKataCount: 1,
        solvedHardCount: isHard ? 1 : 0,
      },
      update: {
        solvedKataCount: { increment: 1 },
        solvedHardCount: isHard ? { increment: 1 } : undefined,
      },
    });

    if (progress.mastered) {
      return false;
    }

    const mastered =
      progress.solvedKataCount >= task.skill.masteryKataCount &&
      progress.solvedHardCount >= 1;

    if (mastered) {
      await this.prisma.userSkillProgress.update({
        where: { id: progress.id },
        data: { mastered: true, masteredAt: new Date() },
      });
      return true;
    }
    return false;
  }

  async touchStreak(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const today = utcDateOnly(new Date());
    const last = user.lastActiveOn
      ? utcDateOnly(user.lastActiveOn)
      : null;

    let streakDays = user.streakDays;
    if (!last) {
      streakDays = 1;
    } else {
      const diffDays = Math.round(
        (today.getTime() - last.getTime()) / (24 * 60 * 60 * 1000),
      );
      if (diffDays === 0) {
        // already counted today
      } else if (diffDays === 1) {
        streakDays += 1;
      } else {
        streakDays = 1;
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        streakDays,
        lastActiveOn: today,
      },
    });
  }
}

function utcDateOnly(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}
