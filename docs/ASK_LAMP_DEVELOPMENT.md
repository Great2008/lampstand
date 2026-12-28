# Ask Lamp development notes

Ask Lamp is being developed on `feature/ask-lamp`. It is not part of the production branch until explicitly approved.

## Product requirements

- Text-only interaction; no voice recognition or online service.
- Answers can be read aloud using the phone's installed text-to-speech voice.
- Holding the Lampstand FAB for three seconds opens Ask Lamp.
- Normal short-tap FAB behaviour remains unchanged.
- Core question handling must work without a network connection.
- Conversation history is stored locally on the device.
- The test Android application uses the separate package ID `org.ccgworld.lampstand.dev` and display name `Lampstand Test`.

## Existing offline assets reused

- The KJV Bible is loaded from the packaged `/kjv.json` asset.
- Hymns are loaded from the packaged `/hymns.json` asset.
- Easton's Bible Dictionary is downloaded at build time and packaged as `/dictionary.json`.
- Bible book names and the existing Bible navigation callback are reused.

## Offline Bible term explanations

- Recognises prompts such as `Explain grace`, `What does covenant mean?` and `Define sanctification`.
- Searches the existing Easton's Bible Dictionary and separately searches the installed KJV for related verses.
- Displays dictionary and Scripture results as separate sources, with verse references that open in the Bible reader.
- The dictionary is a historical 1897 reference work; results are labelled as such and users are encouraged to read Scripture in context.
- If neither local source finds a match, Ask Lamp says so rather than inventing a definition.

## Initial implementation

- `askLampEngine.ts`: deterministic, local-only reference lookup, Bible keyword search, hymn discovery and in-app navigation intents.
- `askLampStore.ts`: IndexedDB conversation history with a localStorage fallback.
- `AskLamp.tsx`: text chat interface, local results and phone-based spoken playback using Android text-to-speech.
- `FabMenu.tsx`: three-second long-press gesture with early-release cancellation.
- `capacitor.config.json`: separate test app identity.
- `.github/workflows/build.yml`: test branch builds upload artifacts but the GitHub Release publishing step runs only on `main`.

## Important limitations for the next milestones

- Offline AI generation is not yet integrated. Current answers are retrieval-based and cite passages from the installed KJV.
- Online assistance is intentionally excluded. Ask Lamp never sends questions or conversation data to a remote service.
- Ask Lamp accepts typed text only. It has no microphone permission or speech recognition. Answers can optionally be read aloud using the phone's installed text-to-speech voice.

## Manual test checklist

1. Install the test APK alongside the production Lampstand app and verify that the two apps do not replace each other.
2. Confirm a short FAB tap still opens the normal menu.
3. Hold the FAB for three seconds and confirm Ask Lamp opens; release early and confirm it does not.
4. Ask for a direct reference such as `John 3:16` and a natural-language reference such as `Explain John 3:16`.
5. Search a topic such as `scriptures about faith`.
6. Search the installed hymns using a title or lyric.
7. Navigate to the Bible, hymns, devotional and prayer journal from Ask Lamp.
8. Enable airplane mode and repeat local searches.
9. Verify Ask Lamp has no microphone button, microphone permission request, or voice playback control.
10. Close and reopen Ask Lamp and verify conversation history remains.
11. Verify dictionary term explanations work in airplane mode.
12. Verify existing Lampstand production package ID, update flow and release assets remain unchanged.
