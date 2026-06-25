import { describe, expect, it } from 'vitest';
import { smokeAll } from './smoke.js';

describe('security-runner smoke', () => {
  it('dry-run passes all subsystems', async () => {
    const { ok, results } = await smokeAll({ dryRun: true });
    expect(ok).toBe(true);
    expect(results.modelaudit).toBe('PASS');
  });
});
