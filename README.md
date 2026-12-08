# Portafoglio for Android

> The mobile companion of [Portafoglio for PC](https://github.com/Dark99p/portafoglio-pc): your accounts, transactions and
> spending reports on phone, tablet and foldable — end-to-end encrypted, with no server in between.

The PC does the heavy work (bank sync, categorisation, reports). The phone receives an **encrypted copy** of the data
through a folder shared with [Syncthing](https://syncthing.net), shows it in a mobile-first UI and sends back the changes
you make (new categories, rules, corrections). No cloud service ever sees the data.

## Screenshots

Taken in the empty **demo mode** (the same app running in a phone frame on the PC): no personal data.

<p>
  <img src="docs/screenshots/android-unlock.png" width="250" alt="Unlock with fingerprint">
  <img src="docs/screenshots/android-home.png" width="250" alt="Overview">
  <img src="docs/screenshots/android-categories.png" width="250" alt="Categories">
</p>

## Features

- Overview, transactions, monthly comparison, categories and rules, account settings
- **One app, three layouts** — phone, tablet and foldable; folding or rotating keeps the open screen and the search text
- Fingerprint unlock (native Java plugin) on top of a password-protected local vault
- Pairing with the PC by scanning a **QR code**: the encryption key is transferred once and never travels again
- Edits made on the phone are queued and re-applied on top of every new copy from the PC, so nothing gets lost

## Sync and security design

```mermaid
sequenceDiagram
    participant PC as Portafoglio (PC)
    participant F as Shared folder (Syncthing)
    participant A as Android app
    PC->>A: QR pairing code (key shared once)
    PC->>F: dal-pc.portafoglio (encrypted snapshot, version n)
    F->>A: snapshot
    A->>A: reject if version is older than the last one seen
    A->>F: dal-telefono-DEVICE.portafoglio (encrypted edits)
    F->>PC: edits applied on next sync
```

- Data at rest is encrypted on the device (key derived with **Argon2** via `hash-wasm`, encryption with **Web Crypto**).
- Each device writes **its own file**, so two devices never edit the same file and Syncthing has no conflicts to resolve.
- Every snapshot carries a version number that only grows: an older copy put back in the folder is refused.
- The Android permissions are checked by a script (`scripts/controlla-apk.ps1`): only fingerprint and camera (for the QR code).

## Architecture

Ports-and-adapters (hexagonal) structure, so the business logic can be tested without a phone:

| Folder | Role |
|---|---|
| `src/dominio` | Pure business rules: balances, monthly summaries, categorisation rules (same results as the PC engine) |
| `src/porte` | Interfaces: storage, encryption, shared folder, camera, fingerprint |
| `src/adattatori` | Real implementations (Capacitor, native folder, Web Crypto) and in-memory fakes for tests |
| `src/casi-uso` | Use cases: vault, sync with the PC, edits |
| `src/schermate` | React screens for phone and tablet |
| `src/disposizione` | Layout logic based on Android window size classes (600 / 840 dp) |

## Tech stack

React · TypeScript · Vite · Capacitor · Java (native plugins) · Vitest + Testing Library · Argon2 (`hash-wasm`) · Web Crypto

## Getting started

```bash
npm ci
npx vitest run          # unit and UI tests
npx tsc --noEmit        # type check
npx vite build && npx cap sync android
```

The APK is built with Android Studio / Gradle (`android/`); signing keys are never stored in the repository.

The code is published **without sample data**: demo mode starts empty, and the tests that need sample data are
listed in `vite.config.ts` and skipped.

## How it was built

This is an **AI-assisted project**. I defined what the app had to do and how it had to look (from an approved mockup),
discussed the architecture and security requirements, directed [Claude Code](https://claude.com/claude-code) through
prompts and tested every screen on real devices, reporting bugs and missing features. The code was written by
Claude Code under that direction.

## License

[MIT](LICENSE) © 2026 Leonardo Pisana
