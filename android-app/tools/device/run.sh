#!/usr/bin/env bash
# Drives the debug app on an emulator the way a person would, and keeps what it saw: screenshots,
# the screen's text, the media session's state and the log. It checks the problems found on a
# phone: buttons and Back after leaving a dua list, playback after leaving a reader, the card
# pictures, prayer times after allowing location, the first-run tour, where the playing ayah sits
# and whether the page follows the recitation into the next surah.
set -u
OUT="$1"; mkdir -p "$OUT"
HERE="$(cd "$(dirname "$0")" && pwd)"
APK="$(ls "$2"/*.apk | head -1)"
PKG=org.fortressofmuslim.app.debug
REPORT="$OUT/report.txt"; : > "$REPORT"
log() { echo "$*" | tee -a "$REPORT"; }
n=0
shot() { n=$((n+1)); local f; f=$(printf "%02d-%s" "$n" "$1"); adb exec-out screencap -p > "$OUT/$f.png"; dump >/dev/null 2>&1 && cp /tmp/ui.xml "$OUT/$f.xml"; log "shot $f"; }
dump() {
  for _ in 1 2 3; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml > /tmp/ui.xml && grep -q "<node" /tmp/ui.xml && return 0
    sleep 1
  done
  return 1
}
# tap "Text" [contains]: taps the first matching node, scrolling down up to three times to find it.
tap() {
  for attempt in 0 1 2 3; do
    calm
    if dump; then
      local xy; xy=$(python3 "$HERE/find.py" /tmp/ui.xml "$1" ${2:-}) && { adb shell input tap $xy; log "tap '$1' at $xy"; sleep 2; return 0; }
    fi
    [ "$attempt" -lt 3 ] && adb shell input swipe 540 1700 540 900 300 && sleep 1
  done
  log "NOT FOUND: '$1'"; return 1
}
back() { adb shell input keyevent 4; log "system back"; sleep 2; }
has() { dump && grep -q "$1" /tmp/ui.xml && log "screen has '$1'" || log "screen lacks '$1'"; }
media() { log "--- media ($1)"; adb shell dumpsys media_session | grep -E "package=$PKG|state=PlaybackState" | head -4 | tee -a "$REPORT"; }
allow() { for t in "While using the app" "Only this time" "Allow"; do dump && python3 "$HERE/find.py" /tmp/ui.xml "$t" >/dev/null && { tap "$t"; return 0; }; done; return 0; }
start() { adb shell am start -W -n "$PKG/org.fortressofmuslim.app.MainActivity" | tee -a "$REPORT"; sleep "${1:-8}"; calm; }
# The emulator's own launcher sometimes stops answering while it settles; keep waiting for it.
# Closing the launcher is surer than waiting on it: it restarts on its own and the dialog goes.
calm() {
  dump || return 0
  local xy
  xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Close app" 2>/dev/null) || xy=$(python3 "$HERE/find.py" /tmp/ui.xml "Wait" 2>/dev/null) || return 0
  adb shell input tap $xy; log "closed a not-responding dialog at $xy"; sleep 2; return 0
}

adb shell settings put global window_animation_scale 0
# The emulator launcher keeps stopping answering and its dialog hides the app from uiautomator.
# Nothing here needs it, since the app is started with am start, so turn it off.
adb shell pm disable-user --user 0 com.google.android.apps.nexuslauncher 2>&1 | tee -a "$REPORT"
adb shell settings put global transition_animation_scale 0
adb install -r "$APK" | tee -a "$REPORT"
sleep 20; calm; adb shell input keyevent 3; sleep 2; calm
adb logcat -c

log "== First run: the tour"
start 12
allow
shot first-run
tap "Next"; tap "Next"; shot tour-step-3
tap "Skip"; sleep 6; shot home-cards
sleep 8; shot home-cards-later
log "== Relaunch: the tour should not come back"
adb shell am force-stop $PKG; start 10; shot relaunch
has "Works without a connection"

log "== Evening, then Back, then buttons"
tap "Evening"; shot evening
tap "‹"; shot after-bar-back
has "Fortress of Muslim"
tap "Morning"; shot morning
back; shot after-system-back
tap "Evening"; shot evening-again
tap "Morning"; shot morning-chip-from-evening
tap "‹"; shot home-again

log "== Dua playback stops on Back"
tap "Morning"
tap '^[0-9]+\. ' regex; shot dua-reader
tap "Listen" contains; sleep 8; media "dua playing"; shot dua-playing
tap "‹"; sleep 2; media "after leaving the dua"; shot after-dua-back

log "== Quran playback stops on Back"
tap "Quran"; shot quran
tap "Al-Fatihah" contains; sleep 3; shot surah
dump && grep -o 'content-desc="[^"]*"' /tmp/ui.xml | sort -u | head -40 >> "$REPORT"
tap "▶ Play" contains; sleep 10; media "surah playing"; shot surah-playing
back; sleep 2; media "after leaving the surah"; shot after-surah-back

log "== The playing ayah sits mid-screen, and the page follows into the next surah"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "route:surah/107?ayah=5" | tee -a "$REPORT"; sleep 5; calm
shot maun-opened-at-5
has "107:5"
tap "▶ Play" contains; sleep 6; media "Al-Ma'un playing"; shot maun-playing
for i in 1 2 3 4 5 6 7 8; do sleep 5; dump && grep -q "Al-Kawthar" /tmp/ui.xml && grep -q "108:" /tmp/ui.xml && break; done
shot after-surah-ends
has "Al-Kawthar"; has "108:1"
media "after moving on"
back; sleep 2

log "== The top bar stays at the top while a surah scrolls"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "route:surah/2" | tee -a "$REPORT"; sleep 5; calm
for i in 1 2 3 4 5; do adb shell input swipe 540 1800 540 500 120; sleep 1; done; sleep 2
shot surah-scrolled-down
dump && python3 "$HERE/find.py" /tmp/ui.xml "Al-Baqarah" | tee -a "$REPORT"
adb shell input swipe 540 900 540 1700 150; sleep 2
shot surah-scrolled-up-a-little
dump && python3 "$HERE/find.py" /tmp/ui.xml "Al-Baqarah" | tee -a "$REPORT"
back; sleep 2

log "== The Duas / Quran / Prayer switch scrolls away with the list, as on the website (expect NOT FOUND)"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "quran" | tee -a "$REPORT"; sleep 4; calm
tap "Juz" contains; sleep 2
for i in 1 2 3 4; do adb shell input swipe 540 1800 540 500 120; sleep 1; done; sleep 2
shot quran-scrolled
dump && python3 "$HERE/find.py" /tmp/ui.xml "Prayer" | tee -a "$REPORT"
dump && python3 "$HERE/find.py" /tmp/ui.xml "Duas" | tee -a "$REPORT"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "home" >/dev/null; sleep 3

log "== The Bismillah has its own Play; an ayah's Play skips the Bismillah"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "route:surah/108" | tee -a "$REPORT"; sleep 5; calm
shot kawthar-opened
tap "Play the Bismillah, then the surah"; sleep 2; shot bismillah-playing
has "Bismillah"; media "Bismillah button"
# The lock screen's next, by ayah (the default): the Bismillah moves on to ayah 1, still Al-Kawthar.
adb shell cmd media_session dispatch next 2>&1 | tee -a "$REPORT"; sleep 3; shot after-media-next
has "108:1"; media "after a media-key next"
adb shell cmd media_session dispatch pause >/dev/null 2>&1; sleep 1
back; sleep 2

log "== The launch intro (fresh start from the icon)"
adb shell am force-stop $PKG; sleep 1
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" >/dev/null
# The emulator takes about 3 s to draw the first frame, so keep taking pictures for 8 s.
for i in $(seq -w 1 24); do adb exec-out screencap -p > "$OUT/intro-$i.png"; done
sleep 3; shot after-intro
log "intro frames: intro-01..24.png"

log "== Prayer times after allowing location"
adb emu geo fix 39.8262 21.4225
tap "Prayer"; shot prayer-before
tap "Allow location"; sleep 2; shot permission-dialog
allow
for i in 1 2 3 4 5 6; do adb emu geo fix 39.8262 21.4225; sleep 3; done
shot prayer-after
has "Fajr"; has "Location needed"; has "Could not get a location fix"

CHECK="$PKG/org.fortressofmuslim.app.debug.DeviceCheckActivity"
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>&1 | tee -a "$REPORT"
log "== The next-prayer widget (drawn by the debug check screen, large and small)"
adb shell am start --activity-clear-task -n "$CHECK" --es check widget | tee -a "$REPORT"; sleep 4; shot widget
adb shell dumpsys appwidget | grep -E "Widget" | head -8 | tee -a "$REPORT"
log "== The calendar, dua and Quran widgets"
adb shell am start --activity-clear-task -n "$CHECK" --es check widgets-more | tee -a "$REPORT"; sleep 4; shot widgets-more
adb shell am start --activity-clear-task -n "$CHECK" --es check widgets-small | tee -a "$REPORT"; sleep 4; shot widgets-small

log "== The Quran player widget"
adb shell am start --activity-clear-task -n "$CHECK" --es check widget-player | tee -a "$REPORT"; sleep 4; shot widget-player
adb shell am start --activity-clear-task -n "$CHECK" --es check player-controls | tee -a "$REPORT"; sleep 19
adb logcat -d -s FortressCheck | grep "player " | tail -8 | tee -a "$REPORT"
adb shell cmd statusbar expand-notifications; sleep 2; shot player-notification
adb shell cmd statusbar collapse
log "== Open the app from its icon while the widget's surah is loaded: it should open that surah"
adb shell am start -W --activity-clear-task -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$PKG/org.fortressofmuslim.app.MainActivity" | tee -a "$REPORT"; sleep 7; calm
shot opened-while-playing
adb logcat -d | grep "opening the playing surah" | tail -2 | tee -a "$REPORT"

log "== Hear the adhan (Settings' test button)"
adb shell am start --activity-clear-task -n "$CHECK" --es check adhan | tee -a "$REPORT"; sleep 1
adb shell dumpsys notification --noredact | grep -E "pkg=$PKG|android.title=|android.text=" | head -12 | tee -a "$REPORT"
adb shell dumpsys audio | grep -iE "usage=USAGE_ALARM|AudioFocus|requester" | head -8 | tee -a "$REPORT"
adb shell cmd statusbar expand-notifications; sleep 2; shot adhan-playing
adb shell cmd statusbar collapse; sleep 1
adb shell am start --activity-clear-task -n "$CHECK" --es check adhan-stop | tee -a "$REPORT"; sleep 3
adb shell dumpsys activity services $PKG | grep -c "AdhanService" | sed 's/^/adhan services still running: /' | tee -a "$REPORT"

log "== The Asr reminder with the adhan on, as the alarm fires it"
adb shell am start --activity-clear-task -n "$CHECK" --es check remind-asr | tee -a "$REPORT"; sleep 5
adb shell cmd statusbar expand-notifications; sleep 2; shot asr-adhan
adb shell dumpsys notification --noredact | grep -E "android.title=|android.text=" | head -8 | tee -a "$REPORT"
adb shell cmd statusbar collapse; sleep 1
adb shell am start --activity-clear-task -n "$CHECK" --es check adhan-stop >/dev/null; sleep 3
adb shell cmd statusbar expand-notifications; sleep 2; shot asr-after-stop
adb shell cmd statusbar collapse; sleep 1

log "== Sunnah reminders and the test reminder"
adb shell cmd statusbar collapse; adb shell service call notification 1 >/dev/null 2>&1
adb shell am start --activity-clear-task -n "$CHECK" --es check sunnah | tee -a "$REPORT"; sleep 4
adb shell cmd statusbar expand-notifications; sleep 2; shot sunnah-notifications
adb shell cmd statusbar collapse; sleep 12
adb shell dumpsys notification --noredact | grep -E "android.title=|android.text=" | head -16 | tee -a "$REPORT"
adb shell cmd statusbar expand-notifications; sleep 2; shot test-reminder
adb shell cmd statusbar collapse; sleep 1

log "== Android Auto: browse the surahs and play one"
adb shell am start --activity-clear-task -n "$CHECK" --es check browse | tee -a "$REPORT"; sleep 10
media "after playing from the library"
adb shell cmd media_session dispatch pause >/dev/null 2>&1; sleep 1

log "== Qibla compass"
adb shell am start -n "$PKG/org.fortressofmuslim.app.MainActivity" --es screen "qibla" | tee -a "$REPORT"; sleep 4; calm
tap "Use live compass"; sleep 4; shot qibla-live
has "Turn"; has "facing the Qibla"

log "== Settings and the tour again"
adb shell input keyevent 3; sleep 2; start 4; shot resume

adb logcat -d > "$OUT/logcat.txt"
grep -E "FATAL EXCEPTION|E AndroidRuntime" "$OUT/logcat.txt" | head -40 > "$OUT/crashes.txt"
grep -E "FortressArt|FortressLocate|FortressCheck" "$OUT/logcat.txt" | head -120 >> "$REPORT"
log "crash lines: $(wc -l < "$OUT/crashes.txt")"
exit 0
