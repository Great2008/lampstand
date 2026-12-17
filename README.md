# Lampstand

**Your Bible. Your Study. Your Spiritual Growth.**

Lampstand is a Bible reading and digital worship companion built to help people engage with Scripture, develop consistent devotional habits, and keep useful study tools in one place. It brings Bible reading, audio Scripture, study resources, hymns, personal notes, prayer journaling, devotional content, and learning activities together in a mobile-friendly application.

The project is developed for the Christian Church of God Mission (CCG WORLD) community and the wider Christian community.

> “Let the word of Christ dwell in you richly in all wisdom...” — Colossians 3:16 (KJV)

## About the project

Lampstand combines everyday Bible reading with practical tools for personal study and worship. The KJV Bible text is included in the built application, so Bible reading does not require a live Bible-text service. Some other content and services—such as devotional updates, audio catalogues, and initial data preparation during builds—use internet access.

Personal study information is stored on the device in the current implementation. Use the built-in backup feature regularly and keep backup files somewhere safe, especially before reinstalling the app or clearing its data.

## Features

### Bible reading and personal study
- Complete 66-book King James Version (KJV) Bible.
- Search Bible text and jump directly to references such as John 3:16.
- Verse selection with highlights, bookmarks, and personal notes.
- Saved verses and notes in one place.
- Bible cross-references for exploring related passages.
- Easton's Bible Dictionary for biblical terms and topics.
- Adjustable text size, system/light/dark themes, and selectable colour palettes.

### Audio Bible
- Listen to available recorded Bible chapters.
- Automatic text-to-speech fallback when a chapter recording is unavailable.
- Playback speed controls and voice selection for text-to-speech.
- Playback controls that integrate with the device's media notification and lock-screen controls.
- Download available chapter recordings for offline listening, with controls to manage saved audio.

### Bible maps
Explore interactive study maps covering key journeys and events, including:
- Abraham's journey.
- The Exodus.
- Joshua's conquest.
- Jesus' ministry.
- Paul's first, second, and third missionary journeys.
- Paul's journey to Rome.

Map coordinates are approximate and intended for Bible study, not turn-by-turn navigation.

### Devotional life
- Daily devotional content, with the ability to check for new entries.
- Daily devotional notifications and reminders.
- Bible reading plans, including the whole Bible in a year, the New Testament in 90 days, and the Gospels in 30 days.
- Personal prayer journal, answered-prayer tracking, and daily prayer reminders.

### Hymns and learning
- Searchable hymn collection with favourites.
- Bible quizzes with Easy, Medium, and Hard levels.
- Quiz topics covering the Old Testament, the life of Jesus, and the early Church.
- Saved best scores for each topic and difficulty.

### Backup and privacy
- Export supported personal information—including prayers, notes, highlights, and favourites—to a backup file.
- Restore personal information from a Lampstand backup.
- Personal study data is stored locally on the device in the current implementation.
- The current version does not provide user-account-based cloud synchronisation.

## Screenshots

Screenshots will be added here as the app's interface evolves.

## Getting started

### Use the Android app

For the latest published Android build, visit the [GitHub Releases](https://github.com/Great2008/lampstand/releases) page and download the APK attached to the latest release.

The official website is [lampstand.ccgworld.org](https://lampstand.ccgworld.org).

Only install APKs from the official project repository or official website. Android may ask you to approve installation from your browser or file manager.

### Run the project locally

**Requirements**
- Node.js (use a current supported LTS release).
- npm.
- Android Studio and Android SDK for Android builds.

**Install dependencies and start the development server:**

```bash
npm install
npm run dev
```

Vite will print the local development address in the terminal.

### Build the web application

```bash
npm install
npm run build
```

The build script prepares the KJV Bible and study datasets before running the Vite production build. An internet connection is required for these data-preparation steps.

### Android project

Lampstand uses Capacitor for its Android application. After building the web assets, sync the Android project:

```bash
npx cap sync android
npx cap open android
```

You can then build and test the Android app using Android Studio or the project's GitHub Actions workflow.

## Releases and versioning

The app version is maintained in `package.json`. The current project version on the `main` branch is **1.10.0**.

Published APKs and version-specific notes are available from [GitHub Releases](https://github.com/Great2008/lampstand/releases). The app can check GitHub Releases for a newer version and direct users to the official website to update.

For each release, review the release notes and verify the APK before distributing it. The repository's GitHub Actions workflow automates the Android build and includes APK validation steps.

## Privacy and data

- Bible reading data is packaged with the application.
- Personal notes, bookmarks, highlights, prayer entries, reading-plan progress, preferences, and other study activity are stored locally in the current app implementation.
- The current version does not provide user-account-based cloud synchronisation.
- Uninstalling the app or clearing its application data can remove locally stored information. Create a backup first and keep it somewhere safe.
- Audio downloads are stored on the device and can use additional storage space.
- Devotional updates and audio catalogues may require an internet connection.
- Bible and study datasets are prepared as part of the build process. Refer to the relevant dataset sources and their licences before redistributing or modifying that content.

Please do not enter information into the app that you would not want stored on your device. Keep backup files private.

## Contributing and feedback

Bug reports, feature suggestions, and contributions are welcome. When reporting a problem, include:
1. The Lampstand version you are using.
2. Your Android version and device model.
3. The steps that reproduce the problem.
4. A screenshot or error message, if available.

Open an issue in the [GitHub repository](https://github.com/Great2008/lampstand/issues) to share feedback or report a bug.

## Credits and acknowledgements

Lampstand brings together open-source application technologies and Bible or study resources. Credit and licensing information for third-party datasets, packages, fonts, and other assets should be retained in their respective source files and notices. If you redistribute the application or its contents, check and comply with each resource's licence.

## Project

- **Name:** Lampstand
- **Current version:** 1.10.0
- **Repository:** [Great2008/lampstand](https://github.com/Great2008/lampstand)
- **Official website:** [lampstand.ccgworld.org](https://lampstand.ccgworld.org)
- **Platform:** Android (Capacitor) and web development build
- **Framework:** React, TypeScript, and Vite

---

*Lampstand — helping believers read the Word, study the Word, and grow in the Word.*
