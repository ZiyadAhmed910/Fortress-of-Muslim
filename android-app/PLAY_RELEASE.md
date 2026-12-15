# Releasing the Android app to Google Play

The Android app is released the same way as the website. The workflow
`.github/workflows/android-play.yml` builds a signed release bundle (`.aab`) and uploads it to Google Play:

| Branch | Website | Android app |
| --- | --- | --- |
| `dev` | test site | Play **internal testing** (the test app) |
| `main` | live site | Play **production** (the live app) |

It runs only when something under `android-app/` changes, and the website's deploy workflows skip
changes that are only there, so each side deploys only when it changed. Website content that the app
bundles (duas, cards, surah pictures) reaches the app at its next release.

Every run also keeps the bundle as a download on the run's page (`fortress-of-muslim-release-N`).
Google still reviews each production release before it reaches people. To have main leave the
production release as a draft that you roll out by hand in Play Console, add the repository variable
`PLAY_PRODUCTION_STATUS` = `draft`.

Android work happens on a branch such as `android/native-app` (never `feature/...`, which merges into
dev by itself). Pushes there build a test APK and run the emulator check; a pull request into dev
brings the change to the test app.

## One-time setup (owner only)

None of these values ever go in chat, a commit or a file in this repository. They live only as
GitHub repository secrets (Settings > Secrets and variables > Actions > New repository secret).

1. **Finish the Play developer account**: identity verification in Play Console.
2. **Create the app** in Play Console with package name `org.fortressofmuslim.app`, and fill in the
   required setup (store listing, privacy policy, data safety, content rating, target audience).
3. **Make an upload key** on any computer with Java (or Android Studio > Build > Generate Signed
   Bundle):

   ```
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Keep `upload.jks` and its passwords somewhere safe. Then make its base64 text:

   ```
   base64 -w0 upload.jks > upload.jks.b64      # macOS: base64 -i upload.jks -o upload.jks.b64
   ```

4. **Add four secrets** for the key:
   - `PLAY_UPLOAD_KEYSTORE_BASE64`: the contents of `upload.jks.b64`
   - `PLAY_UPLOAD_KEYSTORE_PASSWORD`: the keystore password
   - `PLAY_UPLOAD_KEY_ALIAS`: `upload` (or the alias you chose)
   - `PLAY_UPLOAD_KEY_PASSWORD`: the key password (often the same as the keystore password)
5. **First upload by hand.** Google Play only accepts uploads through its API after the app has had
   one release uploaded in Play Console. Re-run the latest "Android app to Google Play" run on dev
   (Actions tab) so a signed bundle is built, download `fortress-of-muslim-release-N` from that run, and upload the `.aab` to the internal
   testing track in Play Console. Accept Play App Signing when asked.
6. **Make a service account** for uploads:
   - In Google Cloud Console, create a project (or use one), enable the **Google Play Android
     Developer API**, create a service account, and create a JSON key for it.
   - In Play Console > Users and permissions, invite the service account's email and give it access
     to this app with the release permissions (Release to testing tracks; add Release to production
     only if you want that later).
   - Add the whole JSON file's text as the secret `PLAY_SERVICE_ACCOUNT_JSON`.
7. **If Play says only draft releases are allowed** (the app's setup isn't finished yet), add the
   repository variable `PLAY_RELEASE_STATUS` = `draft`, and delete it once the app setup is complete.

After that, every Android change merged into dev reaches internal testers, and every one merged into
main goes to production, with no other step.

## Version numbers

The workflow sets `versionCode` to `10000 + run number × 10 + attempt`, so every upload is higher than
the last. The version name stays as `versionName` in `app/build.gradle.kts` (raise it there for a new public
version) unless the Run workflow form gives one.
