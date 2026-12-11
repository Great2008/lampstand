# Lampstand

**Your Bible. Your Study. Your Spiritual Growth.**

Lampstand is a Bible reading and study companion built to help people engage with Scripture, develop consistent devotional habits, and keep useful study tools in one place. It brings Bible reading, study resources, hymns, personal notes, prayer journaling, and learning activities together in a mobile-friendly application.

The project is developed for the Christian Church of God Mission (CCG WORLD) community and the wider Christian community.

> “Let the word of Christ dwell in you richly in all wisdom...” — Colossians 3:16 (KJV)

## About the project

Lampstand is designed around accessible, practical Bible study. Its core reading and personal study experience is intended to remain useful even when an internet connection is unavailable. Personal study information is stored on the device in the current implementation; users should therefore make regular backups before changing or reinstalling the app.

## Features

### Bible reading and study
- King James Version (KJV) Bible reading.
- Search for passages and Bible text.
- Bible cross-references to explore related passages.
- Easton's Bible Dictionary for looking up biblical terms and topics.
- Adjustable reading appearance, including text sizing, themes, and colour options.
- Verse highlights, bookmarks, and personal notes.
- Shareable Bible verse images.

### Devotional life
- Daily Bible verse and notifications.
- Bible reading plans and progress tracking.
- Personal prayer journal and prayer reminders.

### Hymns and learning
- CCG hymn collection with favourites.
- Bible quizzes to review and strengthen biblical knowledge.

### Personalisation and data
- Light and dark appearance options and selectable colour palettes.
- Local storage for personal notes and devotional information.
- Backup and restore tools for supported personal data.

Feature availability may vary by app version. Check the release notes for the exact contents of each release.

## Screenshots

Screenshots will be added here as the app's interface evolves.

## Getting started

### Use the Android app

For the latest published Android build, visit the [GitHub Releases](https://github.com/Great2008/lampstand/releases) page and download the APK attached to the latest release.

Only install APKs from the official project repository. Android may ask you to approve installation from your browser or file manager.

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

The build script prepares the Bible and study data before running the Vite production build.

### Android project

Lampstand uses Capacitor for its Android application. After building the web assets, sync the Android project:

```bash
npx cap sync android
npx cap open android
```

You can then build and test the Android app using Android Studio or the project's GitHub Actions workflow.

## Releases and versioning

The app version is maintained in `package.json`. Published APKs and version-specific notes are available from [Releases](https://github.com/Great2008/lampstand/releases).

For each release, review the release notes and verify the APK before distributing it. The repository's GitHub Actions workflow automates the Android build and includes APK validation steps.

## Privacy and data

- Personal notes, bookmarks, highlights, prayer entries, and other study activity are stored locally in the current app implementation.
- The current version does not provide user-account-based cloud synchronisation.
- Uninstalling the app or clearing its application data can remove locally stored information. Export a backup first and keep it somewhere safe.
- Bible and study datasets are prepared as part of the build process. Refer to the relevant dataset sources and their licences before redistributing or modifying that content.

Please do not enter information into the app that you would not want stored on your device.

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
- **Repository:** [Great2008/lampstand](https://github.com/Great2008/lampstand)
- **Platform:** Android (Capacitor) and web development build
- **Current project version:** 1.2.2

---

*Lampstand — helping believers read the Word, study the Word, and grow in the Word.*
