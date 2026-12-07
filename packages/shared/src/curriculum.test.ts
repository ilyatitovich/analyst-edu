import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MetricContentSchema, TracksFileSchema } from './curriculum.js';

describe('TracksFileSchema', () => {
  it('parses a minimal tracks file', () => {
    const parsed = TracksFileSchema.parse({
      tracks: [
        {
          slug: 'sql',
          title: 'Learn SQL',
          skills: [
            {
              slug: 'select-where',
              title: 'SELECT and WHERE',
              prerequisites: [],
            },
          ],
        },
      ],
    });
    assert.equal(parsed.tracks[0]!.skills[0]!.mastery_kata_count, 5);
  });
});

describe('MetricContentSchema', () => {
  it('parses a metric entry', () => {
    const parsed = MetricContentSchema.parse({
      slug: 'dau',
      title: 'Daily Active Users',
      domain: 'product',
      definition: 'Distinct users per day',
    });
    assert.equal(parsed.formula, '');
    assert.deepEqual(parsed.tags, []);
  });
});
