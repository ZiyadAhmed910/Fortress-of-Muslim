from __future__ import annotations

import hashlib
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
MODULE_IMPORT = re.compile(r"""((?:from\s+|import\s*\(\s*|import\s+)['"]\.{1,2}/[A-Za-z0-9._\-/]+\.js)(?:\?v=[^'"]*)?(['"])""")


def stamp_module_imports(build_version: str) -> int:
    stamped = 0
    # js/others/ holds the features the Others menu loads on demand. They import shell modules
    # (../utils.js), and an unstamped address there would load a second copy of the module, with
    # its own state, beside the one the app is already running.
    for path in sorted((ROOT / "js").rglob("*.js")):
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
        replace(path, r"(icons/[a-z0-9-]+\.(?:svg|png|ico|jpg))(?:\?v=[^\"']*)?",
                rf"\1?v={build_version}")


# What correctSavedQuran() in sw.js compares a phone's saved surahs with. Written from the files being
# published, so nobody has to remember to say that one of them changed.
def write_quran_versions() -> int:
    folder = ROOT / "data" / "quran"
    if not folder.is_dir():
        return 0
    versions = {
        path.relative_to(folder).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()[:10]
        for path in sorted(folder.rglob("*"))
        # index.json and juz.json belong to the app shell, which every update fetches again.
        if path.suffix in (".json", ".woff2") and path.name not in ("versions.json", "index.json", "juz.json")
    }
    (folder / "versions.json").write_text(json.dumps(versions, separators=(",", ":")), encoding="utf-8")
    return len(versions)


# The address the app reads the duas from, and the service worker keeps them under. It was a date somebody
# had to remember to change; taken from the file itself, a changed dua is always a new address.
def stamp_duas() -> None:
    path = ROOT / "data" / "duas.json"
    if not path.exists():
        return
    version = f"duas-{hashlib.sha256(path.read_bytes()).hexdigest()[:10]}"
    replace(ROOT / "js" / "constants.js", r"export const DATA_VERSION = '[^']+';", f"export const DATA_VERSION = '{version}';")
    replace(ROOT / "sw.js", r"(data/duas\.json\?v=)[^']+", rf"\g<1>{version}")


# The version people see in Settings. It used to be "1." plus `git rev-list --count HEAD`, which
# counts every commit on the branch being deployed. main and dev reach the same code through
# different merge commits (each release to production adds one on main only), so test showed 1.382
# while production showed 1.390 although test was the newer build. Now it is the release version in
# pwa-website/package.json (bumped with each release), so the two sites read the same once a
# release is promoted. Both sites show it alone, e.g. "0.51.0", with no build number or test marker.


def release_version() -> str:
    try:
        version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    except Exception:
        return "0.0.0"
    return str(version).strip() or "0.0.0"


def display_version() -> str:
    # Test and production show the same text, so the test site reads exactly what production will.
    return os.environ.get("APP_DISPLAY_VERSION") or release_version()


def main() -> None:
    sha = git_value("rev-parse", "--short=10", "HEAD", fallback="local")
    shown_version = display_version()
    build_version = os.environ.get("APP_BUILD_VERSION", f"build-{sha}")

    replace(
        ROOT / "js" / "constants.js",
        r"export const APP_VERSION = '[^']+';",
        lambda _match: f"export const APP_VERSION = '{shown_version}';",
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
        lambda match: f"{match.group(1)}Version {shown_version}<",
    )
    replace(
        ROOT / "styles.css",
        r"\?v=[^\"')]+",
        f"?v={build_version}",
    )

    stamped_modules = stamp_module_imports(build_version)
    stamp_artwork(build_version)
    stamp_brand(build_version)
    quran_files = write_quran_versions()
    stamp_duas()

    print(f"Stamped app version {shown_version} ({build_version}); {stamped_modules} module file(s) re-imported at this build, {quran_files} Quran files listed")


if __name__ == "__main__":
    main()
