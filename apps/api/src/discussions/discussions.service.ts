import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DiscussionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForTask(taskSlug: string) {
    const task = await this.prisma.task.findUnique({
      where: { slug: taskSlug },
      select: { id: true },
    });
    if (!task) {
      throw new NotFoundException(`Task ${taskSlug} not found`);
    }

    const posts = await this.prisma.discussionPost.findMany({
      where: { taskId: task.id },
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { displayName: true, avatarUrl: true } },
      },
      take: 200,
    });

    return posts.map((post) => ({
      id: post.id,
      body: post.body,
      createdAt: post.createdAt.toISOString(),
      author: {
        displayName: post.user.displayName,
        avatarUrl: post.user.avatarUrl,
      },
    }));
  }

  async create(user: AuthUser, taskSlug: string, body: string) {
    const trimmed = body.trim();
    if (trimmed.length < 3 || trimmed.length > 4000) {
      throw new BadRequestException('Post must be 3–4000 characters');
    }

    const task = await this.prisma.task.findUnique({
      where: { slug: taskSlug },
      select: { id: true },
    });
    if (!task) {
      throw new NotFoundException(`Task ${taskSlug} not found`);
    }

    const post = await this.prisma.discussionPost.create({
      data: {
        taskId: task.id,
        userId: user.id,
        body: trimmed,
      },
      include: {
        user: { select: { displayName: true, avatarUrl: true } },
      },
    });

    return {
      id: post.id,
      body: post.body,
      createdAt: post.createdAt.toISOString(),
      author: {
        displayName: post.user.displayName,
        avatarUrl: post.user.avatarUrl,
      },
    };
  }
}
