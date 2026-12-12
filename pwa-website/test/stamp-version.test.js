import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

// The version shown in Settings. It used to be "1." plus the branch's total commit count, so test
// (dev) and production (main) disagreed even on the same code: main gains a merge commit for every
// release. It is now the release version from package.json alone, the same on test and production.

const ROOT = process.cwd();
const python = process.platform === 'win32' ? 'python' : 'python3';
const release = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version;

const works = [];
function stampCopy(branch) {
  const work = mkdtempSync(join(tmpdir(), 'fortress-version-'));
  works.push(work);
  for (const entry of ['index.html', 'art-preview.html', 'styles.css', 'sw.js', 'manifest.json', 'package.json', 'js', 'tools/stamp_version.py']) {
    if (existsSync(resolve(ROOT, entry))) cpSync(resolve(ROOT, entry), join(work, entry), { recursive: true });
  }
  const env = { ...process.env, APP_BUILD_VERSION: 'build-0123456789', GITHUB_REF_NAME: branch, PYTHONDONTWRITEBYTECODE: '1' };
  delete env.APP_DISPLAY_VERSION;
  delete env.APP_CHANNEL;
  env.GIT_DIR = join(work, 'no-git'); // no history here, whatever folder tmpdir() is in
  execFileSync(python, [join(work, 'tools', 'stamp_version.py')], { cwd: work, env, stdio: 'pipe' });
  return {
    html: readFileSync(join(work, 'index.html'), 'utf8'),
    constants: readFileSync(join(work, 'js', 'constants.js'), 'utf8'),
  };
}
afterAll(() => works.forEach((work) => rmSync(work, { recursive: true, force: true })));

describe('the display version', () => {
  it('stamps the release version alone into Settings and constants.js, on test and production alike', () => {
    for (const branch of ['main', 'dev']) {
      const { html, constants } = stampCopy(branch);
      expect(html).toContain(`id="appVersion" aria-label="App version">Version ${release}</div>`);
      expect(constants).toContain(`export const APP_VERSION = '${release}';`);
      expect(html).not.toContain('test<');
    }
  });
});
