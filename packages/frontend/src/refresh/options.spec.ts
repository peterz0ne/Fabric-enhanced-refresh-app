import { describe, expect, it } from 'vitest';

import { DEFAULT_FORM, toOptions } from './options';

describe('toOptions', () => {
  it('sends the defaults without optional fields', () => {
    expect(toOptions(DEFAULT_FORM)).toEqual({
      type: 'automatic',
      commitMode: 'transactional',
      maxParallelism: 10,
      retryCount: 0,
      timeout: '05:00:00',
      applyRefreshPolicy: true,
    });
  });

  it('turns the refresh policy off for partialBatch', () => {
    const options = toOptions({
      ...DEFAULT_FORM,
      commitMode: 'partialBatch',
      effectiveDate: '2026-01-31',
    });
    expect(options.applyRefreshPolicy).toBe(false);
    expect(options).not.toHaveProperty('effectiveDate');
  });

  it('drops blank object rows and blank partitions', () => {
    const options = toOptions({
      ...DEFAULT_FORM,
      objects: [
        { table: ' Sales ', partition: '' },
        { table: '', partition: '' },
        { table: 'Sales', partition: '2026' },
      ],
    });
    expect(options.objects).toEqual([
      { table: 'Sales' },
      { table: 'Sales', partition: '2026' },
    ]);
  });
});
