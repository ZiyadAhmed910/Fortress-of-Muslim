import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// The version shown in Settings. It used to be "1." plus the branch's total commit count, so test
// (dev) and production (main) disagreed even on the same code: main gains a merge commit for every
// release. It is now the release version from package.json, a build number that counts only
// non-merge commits, and a "test" marker on test builds.

const ROOT = process.cwd();
const python = process.platform === 'win32' ? 'python' : 'python3';
const release = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version;
const DOT = '·';

function displayVersion(build, channel) {
  const script = [
    'import sys',
    `sys.path.insert(0, ${JSON.stringify(join(ROOT, 'tools'))})`,
    'import stamp_version',
    'print(stamp_version.display_version_for(sys.argv[1], sys.argv[2], sys.argv[3]))',
  ].join('\n');
  const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
  return execFileSync(python, ['-c', script, '0.51.0', build, channel], { encoding: 'utf8', env }).trim();
}

const works = [];
function stampCopy(channel) {
  const work = mkdtempSync(join(tmpdir(), 'fortress-version-'));
  works.push(work);
  for (const entry of ['index.html', 'art-preview.html', 'styles.css', 'sw.js', 'manifest.json', 'package.json', 'js', 'tools/stamp_version.py']) {
    if (existsSync(resolve(ROOT, entry))) cpSync(resolve(ROOT, entry), join(work, entry), { recursive: true });
  }
  const env = { ...process.env, APP_BUILD_VERSION: 'build-0123456789', APP_CHANNEL: channel };
  delete env.APP_DISPLAY_VERSION;
  env.GIT_DIR = join(work, 'no-git'); // no history here, whatever folder tmpdir() is in
  execFileSync(python, [join(work, 'tools', 'stamp_version.py')], { cwd: work, env, stdio: 'pipe' });
  return {
    html: readFileSync(join(work, 'index.html'), 'utf8'),
    constants: readFileSync(join(work, 'js', 'constants.js'), 'utf8'),
  };
}
afterAll(() => works.forEach((work) => rmSync(work, { recursive: true, force: true })));

describe('the display version', () => {
  it('reads the same on production and test for the same build, with a marker on test', () => {
    expect(displayVersion('243', 'production')).toBe(`0.51.0 ${DOT} build 243`);
    expect(displayVersion('243', 'test')).toBe(`0.51.0 ${DOT} build 243 ${DOT} test`);
  });

  it('leaves the build number out when git cannot give one', () => {
    expect(displayVersion('', 'production')).toBe('0.51.0');
  });

  it('stamps the release version into Settings and constants.js', () => {
    for (const [channel, marker] of [['production', ''], ['test', ` ${DOT} test`]]) {
      const { html, constants } = stampCopy(channel);
      // The copy has no git history, so it carries the release version alone.
      expect(html).toContain(`id="appVersion" aria-label="App version">Version ${release}${marker}</div>`);
      expect(constants).toContain(`export const APP_VERSION = '${release}${marker}';`);
    }
  });

  it('counts only non-merge commits, so a release merge on main does not change the number', () => {
    const stamp = readFileSync(resolve(ROOT, 'tools', 'stamp_version.py'), 'utf8');
    expect(stamp).toContain('"rev-list", "--count", "--no-merges", "HEAD"');
  });
});
