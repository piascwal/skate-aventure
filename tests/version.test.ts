import { describe, expect, it } from 'vitest';
import { compareVersions, estPlusRecente, versionDe } from '../src/moteur/version';

describe('versions', () => {
  it('compare les numéros un à un', () => {
    expect(compareVersions('1.10.0', '1.9.9')).toBe(1);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
    expect(estPlusRecente('0.1.0', '0.1.0')).toBe(false);
    expect(estPlusRecente('0.2.0', '0.1.9')).toBe(true);
  });

  it('lit version.json et refuse le reste', () => {
    expect(versionDe({ version: '1.4.0', commit: 'abc' })).toBe('1.4.0');
    expect(versionDe({ version: '<script>' })).toBeNull();
    expect(versionDe('1.0')).toBeNull();
  });
});
