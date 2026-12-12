from __future__ import annotations

import json
import os
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent


def git_value(*args: str, fallback: str) -> str:
    try:
        return subprocess.check_output(["git", *args], cwd=REPO, text=True).strip()
    except Exception:
        return fallback


def replace(path: Path, pattern: str, value) -> None:
    text = path.read_text(encoding="utf-8")
    updated = re.sub(pattern, value, text)
    if updated != text:
        path.write_text(updated, encoding="utf-8")


# Only index.html's entry point (js/app.js) carried a ?v= cache-buster, while every module it
# imports did not. The host serves js/ with max-age (its mod_expires overrides our .htaccess
# no-cache rule), so after a deploy the browser paired a fresh app.js with hours-stale modules --
# app.js would call into a module missing the exports it expected, init() would throw, and the
# boot fallback appeared. Reloading could not fix it because clearing the service worker and
# CacheStorage leaves the HTTP cache untouched. Stamping every import makes the URL itself change
# per build, so a stale module can never be paired with a new one regardless of host headers.
MODULE_IMPORT = re.compile(r"""(from\s+['"]\./[A-Za-z0-9._\-/]+\.js)(?:\?v=[^'"]*)?(['"])""")


def stamp_module_imports(build_version: str) -> int:
    stamped = 0
    for path in sorted((ROOT / "js").glob("*.js")):
        text = path.read_text(encoding="utf-8")
        updated = MODULE_IMPORT.sub(rf"\1?v={build_version}\2", text)
        if updated != text:
            path.write_text(updated, encoding="utf-8")
            stamped += 1
    return stamped


def stamp_artwork(build_version: str) -> None:
    # Stamp image references so the controller is not paired with an earlier deploy's artwork.
    # The gallery controller is generated inline to support opening the HTML through file://.
    for name in ("index.html", "art-preview.html"):
        path = ROOT / name
        if not path.exists():
            continue
        replace(path, r"(assets/cards/living/(?:full/|still/)?[a-z-]+\.svg)(?:\?v=[^\"']*)?",
                rf"\1?v={build_version}")


def stamp_brand(build_version: str) -> None:
    # Keep HTML, installed-app icons, media artwork and notification icons at the same build.
    # Service-worker icon URLs already interpolate APP_VERSION in its precache manifest.
    paths = [*ROOT.glob("*.html"), ROOT / "manifest.json", *(ROOT / "js").glob("*.js")]
    for path in paths:
        replace(path, r"(icons/[a-z0-9-]+\.(?:svg|png|ico))(?:\?v=[^\"']*)?",
                rf"\1?v={build_version}")


# The version people see in Settings. It used to be "1." plus `git rev-list --count HEAD`, which
# counts every commit on the branch being deployed. main and dev reach the same code through
# different merge commits (each release to production adds one on main only), so test showed 1.382
# while production showed 1.390 although test was the newer build. Now it is built from:
#   - the release version in pwa-website/package.json (bumped with each release), and
#   - a build number that counts only non-merge commits. Merge commits carry no code of their own,
#     so the same code gives the same number on dev and on main, and a newer build is always higher.
# Test builds add a "test" marker. Production: "0.51.0 · build 243". Test: "0.51.0 · build 245 · test".


def release_version() -> str:
    try:
        version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    except Exception:
        return "0.0.0"
    return str(version).strip() or "0.0.0"


def build_number() -> str:
    value = git_value("rev-list", "--count", "--no-merges", "HEAD", fallback="")
    return value if value.isdigit() else ""


def channel() -> str:
    # The deploy workflows set APP_CHANNEL. Without it, a build from main is production and any
    # other branch is a test build, so a hand-run stamp can't pass a test build off as production.
    explicit = os.environ.get("APP_CHANNEL", "").strip().lower()
    if explicit:
        return explicit
    branch = os.environ.get("GITHUB_REF_NAME") or git_value("rev-parse", "--abbrev-ref", "HEAD", fallback="")
    return "production" if branch == "main" else "test"


def display_version_for(release: str, build: str, deploy_channel: str) -> str:
    parts = [release]
    if build:
        parts.append(f"build {build}")
    if deploy_channel != "production":
        parts.append(deploy_channel)
    return " \u00b7 ".join(parts)


def main() -> None:
    sha = git_value("rev-parse", "--short=10", "HEAD", fallback="local")
    display_version = os.environ.get("APP_DISPLAY_VERSION") or display_version_for(
        release_version(), build_number(), channel()
    )
    build_version = os.environ.get("APP_BUILD_VERSION", f"build-{sha}")

    replace(
        ROOT / "js" / "constants.js",
        r"export const APP_VERSION = '[^']+';",
        lambda _match: f"export const APP_VERSION = '{display_version}';",
    )
    replace(
        ROOT / "js" / "constants.js",
        r"export const BUILD_VERSION = '[^']+';",
        f"export const BUILD_VERSION = '{build_version}';",
    )
    replace(
        ROOT / "sw.js",
        r"const APP_VERSION = '[^']+';",
        f"const APP_VERSION = '{build_version}';",
    )
    replace(
        ROOT / "index.html",
        r"styles\.css\?v=[^\"']+",
        f"styles.css?v={build_version}",
    )
    # The entry script, and every stylesheet and module index.html preloads (see its head). The
    # preload URLs must be exactly the ones styles.css and the imports ask for, or the browser
    # fetches each file twice.
    replace(
        ROOT / "index.html",
        r"((?:js|css)/[A-Za-z0-9._\-]+\.(?:js|css))\?v=[^\"']+",
        rf"\1?v={build_version}",
    )
    replace(
        ROOT / "index.html",
        r'(id="appVersion"[^>]*>)Version [^<]*<',
        lambda match: f"{match.group(1)}Version {display_version}<",
    )
    replace(
        ROOT / "styles.css",
        r"\?v=[^\"')]+",
        f"?v={build_version}",
    )

    stamped_modules = stamp_module_imports(build_version)
    stamp_artwork(build_version)
    stamp_brand(build_version)

    print(f"Stamped app version {display_version} ({build_version}); {stamped_modules} module file(s) re-imported at this build")


if __name__ == "__main__":
    main()
