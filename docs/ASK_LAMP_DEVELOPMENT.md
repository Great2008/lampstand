# Ask Lamp development notes

Ask Lamp is being developed on `feature/ask-lamp`. It is not part of the production branch until explicitly approved.

## Product requirements

- Text and voice interaction; English is the first voice language.
- Holding the Lampstand FAB for three seconds opens Ask Lamp in voice mode.
- Normal short-tap FAB behaviour remains unchanged.
- Core question handling must work without a network connection.
- Conversation history is stored locally on the device.
- Online assistance is opt-in only. A question must never be sent remotely without a clear user action.
- The test Android application uses the separate package ID `org.ccgworld.lampstand.dev` and display name `Lampstand Test`.

## Existing offline assets reused

- The KJV Bible is loaded from the packaged `/kjv.json` asset.
- Hymns are loaded from the packaged `/hymns.json` asset.
- Bible book names and the existing Bible navigation callback are reused.
- Existing Capacitor Text-to-Speech integration is reused for spoken answers, subject to an English voice being installed on the device.

## Initial implementation

- `askLampEngine.ts`: deterministic, local-only reference lookup, Bible keyword search, hymn discovery and in-app navigation intents.
- `askLampStore.ts`: IndexedDB conversation history with a localStorage fallback.
- `AskLamp.tsx`: chat interface, local results, spoken answer playback and an explicit online-consent placeholder.
- `FabMenu.tsx`: three-second long-press gesture with early-release cancellation.
- `capacitor.config.json`: separate test app identity.
- `.github/workflows/build.yml`: test branch builds upload artifacts but the GitHub Release publishing step runs only on `main`.

## Important limitations for the next milestones

- Offline speech-to-text uses the Vosk Android SDK with the bundled `vosk-model-small-en-us-0.15` model. The model is unpacked into app-private storage on first use; recognition runs on-device and has no online fallback.
- Offline AI generation is not yet integrated. Current answers are retrieval-based and cite passages from the installed KJV.
- The online consent UI is a placeholder in this milestone; it deliberately sends no data.
- Device text-to-speech uses the Android system voice. Users may need to download an English voice in Android settings for offline playback.

## Offline voice model

- Vosk Android SDK `com.alphacephei:vosk-android:0.3.75` is added during the Android test build.
- The small US English model (`vosk-model-small-en-us-0.15`) is downloaded by GitHub Actions and bundled into the test APK; it is not downloaded by the app at runtime.
- The model is approximately 40 MB before extraction. First use copies it into app-private storage. The app does not call Android's online speech recognizer and does not upload microphone audio.
- US English training does not guarantee good recognition of Nigerian accents. Device testing is required before treating voice input as reliable.

## Manual test checklist

1. Install the test APK alongside the production Lampstand app and verify that the two apps do not replace each other.
2. Confirm a short FAB tap still opens the normal menu.
3. Hold the FAB for three seconds and confirm Ask Lamp opens; release early and confirm it does not.
4. Ask for a direct reference such as `John 3:16` and a natural-language reference such as `Explain John 3:16`.
5. Search a topic such as `scriptures about faith`.
6. Search the installed hymns using a title or lyric.
7. Navigate to the Bible, hymns, devotional and prayer journal from Ask Lamp.
8. Enable airplane mode and repeat local searches.
9. Close and reopen Ask Lamp and verify conversation history remains.
10. Verify that declining online assistance sends no question and that the current consent placeholder sends nothing even when approved.
11. Verify existing Lampstand production package ID, update flow and release assets remain unchanged.
