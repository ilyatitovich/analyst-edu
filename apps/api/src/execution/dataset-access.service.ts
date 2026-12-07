import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  LearnerDatasetSlugSchema,
  type RunDataset,
} from '@analyst-edu/shared';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SandboxRole } from './adapters/dialect-adapter.js';

export type DatasetAccess = {
  role: SandboxRole;
};

/**
 * Ensures a learner may only run against built-in visible datasets or
 * upload schemas they own / that are marked public.
 */
@Injectable()
export class DatasetAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveLearnerAccess(
    dataset: RunDataset,
    user: AuthUser | null | undefined,
  ): Promise<DatasetAccess> {
    const builtin = LearnerDatasetSlugSchema.safeParse(dataset);
    if (builtin.success) {
      return { role: 'learner' };
    }

    if (!/^u_[a-z0-9_]+$/i.test(dataset)) {
      throw new ForbiddenException('Unknown dataset');
    }

    const row = await this.prisma.userDataset.findFirst({
      where: { schemaName: dataset },
    });
    if (!row) {
      throw new NotFoundException('Dataset not found');
    }
    if (row.isPublic) {
      return { role: 'learner' };
    }
    if (!user || row.userId !== user.id) {
      throw new ForbiddenException('This dataset is private');
    }
    // Private owner: read-only loader session (no shared-role GRANT).
    return { role: 'owner' };
  }
}
