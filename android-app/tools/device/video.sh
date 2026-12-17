#!/usr/bin/env bash
# Records a short screen video for Play's foreground service form: a surah download that keeps
# going in the background with its notification, then recitation that keeps playing from the
# notification and the lock screen.
set -u
OUT="$1"; mkdir -p "$OUT"
HERE="$(cd "$(dirname "$0")" && pwd)"
APK="$(ls "$2"/*.apk | head -1)"
PKG=org.fortressofmuslim.app.debug
LOG="$OUT/video-report.txt"; : > "$LOG"
log() { echo "$*" | tee -a "$LOG"; }
dump() { for _ in 1 2 3; do adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml > /tmp/ui.xml && grep -q "<node" /tmp/ui.xml && return 0; sleep 1; done; return 1; }
calm() { dump || return 0; local xy; xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Close app" 2>/dev/null) || xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Wait" 2>/dev/null) || return 0; adb shell input tap $xy; log "closed a not-responding dialog"; sleep 2; }
tap() { for _ in 1 2 3 4; do calm; if dump; then local xy; xy=$(python3 "$HERE/find.py" /tmp/ui.xml "$1" ${2:-}) && { adb shell input tap $xy; log "tap '$1' at $xy"; return 0; }; fi; sleep 2; done; log "NOT FOUND: '$1'"; return 1; }
n=0; shot() { n=$((n+1)); adb exec-out screencap -p > "$OUT/$(printf %02d "$n")-$1.png"; log "shot $1"; }

adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell locksettings set-disabled false >/dev/null 2>&1
adb install -r "$APK" | tee -a "$LOG"
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS
sleep 20; calm; adb shell input keyevent 3; sleep 3; calm

# First run: pass the tour before recording.
adb shell am start -W -n "$PKG/org.fortressofmuslim.app.MainActivity" >/dev/null; sleep 12; calm
tap "Skip" || adb shell input tap 212 1602; sleep 5
adb shell input keyevent 3; sleep 3; calm

log "== recording"
adb shell screenrecord --bit-rate 6000000 --time-limit 170 /sdcard/fgs.mp4 &
REC=$!
sleep 2

# 1. Download a long surah, leave the app, show the download notification.
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "route:surah/2" >/dev/null; sleep 6; calm
tap "⬇" || { log "download by position"; adb shell input tap 491 2236; }; sleep 6; shot downloading
adb shell input keyevent 3; sleep 4; calm
adb shell cmd statusbar expand-notifications; sleep 8; shot download-notification
adb shell cmd statusbar collapse; sleep 2
adb shell dumpsys notification --noredact | grep -E "android.title=" | head -6 | tee -a "$LOG"

# 2. Play a surah, leave the app, show the player in notifications and on the lock screen.
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "route:surah/1" >/dev/null; sleep 6; calm
tap "Play the surah" contains || { log "play by position"; adb shell input tap 390 2236; }; sleep 8; shot playing
adb shell input keyevent 3; sleep 4; calm
adb shell cmd statusbar expand-notifications; sleep 8; shot player-notification
adb shell cmd statusbar collapse; sleep 2
adb shell input keyevent 26; sleep 3
adb shell input keyevent 224; sleep 5; shot lock-screen
adb shell cmd media_session dispatch pause >/dev/null 2>&1; sleep 3; shot lock-paused
adb shell cmd media_session dispatch play >/dev/null 2>&1; sleep 8; shot lock-playing
adb shell dumpsys media_session | grep -E "package=$PKG|state=PlaybackState" | head -4 | tee -a "$LOG"

adb shell pkill -INT screenrecord; sleep 4; wait $REC 2>/dev/null
adb pull /sdcard/fgs.mp4 "$OUT/fortress-foreground-services.mp4" | tee -a "$LOG"
ls -la "$OUT" | tee -a "$LOG"
adb logcat -d | grep -E "FATAL EXCEPTION" | head -5 | tee -a "$LOG"
exit 0
