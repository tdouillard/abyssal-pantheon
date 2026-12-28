// The version line and the "What's new" panel read the package version and the top entry of CHANGELOG.md.
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { versionsOf } from '../../vendor/hub-kit/elements/changelog.js';
import { changelogAttributes, loadChangelog } from '../../src/ui/changelog';

describe('version line', () => {
  it('shows the version from package.json', () => {
    expect(changelogAttributes().version).toBe(pkg.version);
  });
});

describe("What's new panel", () => {
  it('opens with the top entry of CHANGELOG.md, the current version', async () => {
    const [top] = versionsOf(await loadChangelog());
    expect(top?.version).toBe(pkg.version);
    expect(top?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
