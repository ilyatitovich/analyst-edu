import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { AdapterRegistry } from './adapters/adapter.registry.js';
import {
  EXECUTION_QUEUE,
  EXECUTION_WORKER_CONCURRENCY,
} from './constants.js';
import type {
  ExecutionJobData,
  ExecutionJobResult,
} from './execution.types.js';

@Processor(EXECUTION_QUEUE, {
  concurrency: EXECUTION_WORKER_CONCURRENCY,
  limiter: {
    max: 20,
    duration: 1000,
  },
})
export class ExecutionProcessor extends WorkerHost {
  private readonly logger = new Logger(ExecutionProcessor.name);

  constructor(private readonly adapters: AdapterRegistry) {
    super();
    this.logger.log(
      `SQL execution worker ready (concurrency=${EXECUTION_WORKER_CONCURRENCY})`,
    );
  }

  async process(job: Job<ExecutionJobData, ExecutionJobResult>): Promise<ExecutionJobResult> {
    const { request, limits, role } = job.data;
    if (!request.dataset) {
      throw new Error('Queued execution requires a dataset');
    }
    const adapter = this.adapters.get(request.dialect);
    return adapter.run(request.sql, request.dataset, limits, role ?? 'learner');
  }
}
