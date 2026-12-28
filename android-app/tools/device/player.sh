#!/usr/bin/env bash
# Checks what the media player leaves in the notification shade, for one APK: a dua paused and the
# app swiped away from Recents (a tester's report), a dua left to finish, and a surah playing when
# the app is swiped away, then paused. Writes screenshots and player-report.txt to $1.
set -u
OUT="$1"; mkdir -p "$OUT"
HERE="$(cd "$(dirname "$0")" && pwd)"
APK="$(ls "$2"/*.apk | head -1)"
PKG=org.fortressofmuslim.app.debug
LOG="$OUT/player-report.txt"; : > "$LOG"
log() { echo "$*" | tee -a "$LOG"; }
dump() { for _ in 1 2 3; do adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml > /tmp/ui.xml && grep -q "<node" /tmp/ui.xml && return 0; sleep 1; done; return 1; }
calm() { dump || return 0; local xy; xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Close app" 2>/dev/null) || xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Wait" 2>/dev/null) || return 0; adb shell input tap $xy; log "closed a not-responding dialog"; sleep 2; }
tap() { for _ in 1 2 3 4; do calm; if dump; then local xy; xy=$(python3 "$HERE/find.py" /tmp/ui.xml "$1" ${2:-}) && { adb shell input tap $xy; log "tap '$1' at $xy"; return 0; }; fi; sleep 2; done; log "NOT FOUND: '$1'"; return 1; }
n=0; shot() { n=$((n+1)); adb exec-out screencap -p > "$OUT/$(printf %02d "$n")-$1.png"; log "shot $(printf %02d "$n")-$1"; }

# What the shade holds: the app's notifications with their flags (2 = ongoing, 64 = foreground
# service: either one means it can't be swiped away), and the media sessions.
state() {
  log "--- $1"
  adb shell dumpsys notification --noredact | awk -v p="$PKG" '
    /NotificationRecord\(/ { show = index($0, "pkg=" p) > 0 }
    show && /NotificationRecord\(|flags=|android.title=|android.text=/ { gsub(/^ +/, ""); print "  " $0 }' | head -12 | tee -a "$LOG"
  local count; count=$(adb shell dumpsys notification --noredact | grep -c "pkg=$PKG")
  log "  notifications from the app: $count"
  adb shell dumpsys media_session | grep -E "package=$PKG|state=PlaybackState|active=" | grep -A2 "package=$PKG" | head -6 | sed 's/^/  /' | tee -a "$LOG"
  log "  app tasks in Recents: $(tasks)"
}
shade() { adb shell cmd statusbar expand-notifications; sleep 4; shot "$1"; adb shell cmd statusbar collapse; sleep 2; }
tasks() { adb shell dumpsys activity recents | grep -c "realActivity=.*$PKG"; }
close_from_recents() {
  for try in 1 2 3; do
    adb shell input keyevent KEYCODE_APP_SWITCH; sleep 4
    [ "$try" = 1 ] && shot recents
    adb shell input swipe 540 1250 540 80 350; sleep 3
    [ "$(tasks)" = 0 ] && break
  done
  adb shell input keyevent 3; sleep 3
  log "closed the app from Recents (app tasks left: $(tasks))"
}
open() { adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" ${1:+--es screen "$1"} >/dev/null; sleep 6; calm; }

adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb uninstall $PKG >/dev/null 2>&1
adb install -r "$APK" | tee -a "$LOG"
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS
sleep 10; calm; adb shell input keyevent 3; sleep 2
adb shell am start -W -n "$PKG/org.fortressofmuslim.app.MainActivity" >/dev/null; sleep 10; calm
tap "Skip"; sleep 4

log "== 0. Dua paused with the app in the background: can it be swiped away?"
tap "Morning"; sleep 2
tap '^[0-9]+\. ' regex; sleep 3
tap "Listen" contains; sleep 6
adb shell cmd media_session dispatch pause; sleep 2
adb shell input keyevent 3; sleep 3
state "dua paused, app in the background"
sleep 40
state "40 seconds paused (flags without 64 and 32 can be swiped)"
shade dua-paused-40s
adb shell cmd media_session dispatch play; sleep 5
state "played again from the media controls"
adb shell cmd media_session dispatch pause; sleep 2
open

log "== 1. Dua paused, then the app swiped away (the tester's case)"
tap "‹"; sleep 2
tap "Morning"; sleep 2
tap '^[0-9]+\. ' regex; sleep 3
tap "Listen" contains; sleep 8
state "dua playing"
adb shell cmd media_session dispatch pause; sleep 3
state "dua paused"
adb shell input keyevent 3; sleep 3
close_from_recents
state "app closed with the dua paused"
shade dua-paused-after-close
sleep 30
state "30 seconds later"
shade dua-paused-30s-later

log "== 2. Dua left to finish in the background"
open; tap "‹"; sleep 2; tap "Morning"; sleep 2
tap '^[0-9]+\. ' regex; sleep 3
tap "Listen" contains; sleep 3
adb shell input keyevent 3; sleep 3
state "dua playing, app in the background"
for i in $(seq 1 18); do
  adb shell dumpsys media_session | grep -A3 "package=$PKG" | grep -q "state=PlaybackState {state=3" || break
  sleep 5
done
sleep 5
state "after the dua finished"
shade dua-finished

log "== 3. Surah playing, app swiped away, then paused"
open "route:surah/2"; sleep 2
tap "Play the surah" contains || tap "▶ Play" contains; sleep 10
adb shell input keyevent 3; sleep 3
close_from_recents
sleep 5
state "app closed while the surah plays (should keep playing)"
shade surah-playing-after-close
adb shell cmd media_session dispatch pause; sleep 4
state "surah paused after the app was closed"
shade surah-paused-after-close

adb logcat -d | grep -E "FATAL EXCEPTION" -A6 | head -20 | tee -a "$LOG"
exit 0
