import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  WrittenFeedbackRequestSchema,
  type WrittenFeedbackRequest,
  type WrittenFeedbackResponse,
} from '@analyst-edu/shared';
import type { AppConfig } from '../config/configuration.js';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);
  private readonly llm;

  constructor(config: ConfigService<AppConfig, true>) {
    this.llm = config.get('llm', { infer: true });
  }

  async reviewWritten(raw: unknown): Promise<WrittenFeedbackResponse> {
    const input = WrittenFeedbackRequestSchema.parse(raw);
    if (this.llm.enabled && this.llm.apiKey) {
      try {
        return await this.reviewWithLlm(input);
      } catch (error) {
        this.logger.warn(
          `LLM feedback failed, falling back to checklist: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return this.reviewWithChecklist(input);
  }

  private reviewWithChecklist(
    input: WrittenFeedbackRequest,
  ): WrittenFeedbackResponse {
    const text = input.text.toLowerCase();
    const checklist = (input.checklist.length > 0
      ? input.checklist
      : [
          'States a clear recommendation',
          'References a metric or effect size',
          'Mentions a caveat or limitation',
        ]
    ).map((item) => {
      const tokens = item
        .toLowerCase()
        .split(/\W+/)
        .filter((t) => t.length > 3)
        .slice(0, 3);
      const passed =
        tokens.length === 0
          ? text.length > 80
          : tokens.some((token) => text.includes(token));
      return {
        item,
        passed,
        note: passed ? undefined : 'Not clearly covered in the write-up',
      };
    });

    const passedCount = checklist.filter((c) => c.passed).length;
    const score = checklist.length === 0 ? 0 : passedCount / checklist.length;

    return {
      provider: 'checklist',
      score,
      summary:
        score >= 0.67
          ? 'Solid draft — covers most of the expected points.'
          : 'Add a clearer recommendation, cite a metric, and note a limitation.',
      checklist,
      suggestions:
        score >= 0.67
          ? []
          : [
              'Lead with the decision you recommend.',
              'Quantify the effect (lift, retention, revenue).',
              'Call out uncertainty or next experiments.',
            ],
    };
  }

  private async reviewWithLlm(
    input: WrittenFeedbackRequest,
  ): Promise<WrittenFeedbackResponse> {
    const checklist =
      input.checklist.length > 0
        ? input.checklist
        : [
            'States a clear recommendation',
            'References a metric or effect size',
            'Mentions a caveat or limitation',
          ];

    const response = await fetch(`${this.llm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.llm.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.llm.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You grade analyst written conclusions. Return JSON with keys score (0-1), summary, checklist (array of {item, passed, note}), suggestions (string array).',
          },
          {
            role: 'user',
            content: JSON.stringify({
              taskId: input.taskId,
              checklist,
              text: input.text,
            }),
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty LLM response');
    }
    const parsed = JSON.parse(content) as WrittenFeedbackResponse;
    return {
      provider: 'llm',
      score: Number(parsed.score) || 0,
      summary: String(parsed.summary ?? 'Reviewed'),
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    };
  }
}
