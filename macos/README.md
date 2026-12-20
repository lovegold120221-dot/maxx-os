# Max OS for macOS

This folder ships **two** coordinated pieces:

1. **Runnable macOS Desktop Companion (Electron)** — ready to run and package into `Max OS.dmg`:
   - `setup.html`: macOS onboarding window (`max` titlebar, glowing orb, Microphone / Screen Recording / Accessibility permission checks, `Conversation captions (CC)` toggle, `Start Max` button).
   - `orb.html`: Transparent always-on-top floating orb with live bilingual caption pill and `CC` toggle.
   - `main.js` & `preload.js`: Context-isolated IPC bridge, menu bar tray, and macOS permission handlers.
   - `build-dmg.sh` & `.github/workflows/build-mac-dmg.yml`: Build `Max OS-*.dmg` (`arm64` + `x64`) on macOS or in GitHub Actions without owning a Mac.

2. **Native SwiftUI/AppKit Computer-Use Contracts (`Contracts/`)** — starting point for the M0.1–M7 roadmap:
   - `Contracts/DesktopController.swift`: `DesktopController`, `InputLease`, `Observation`, `TargetRef`, `ToolCall`, `ToolResult`, `Postcondition`, and `Evidence`.
   - `Contracts/desktop_manifest.json`: Desktop system instruction, release gates, initial Mac tool declarations, and M0.1–M7 milestones.

## Build the downloadable `.dmg` on macOS

```bash
chmod +x build-dmg.sh
./build-dmg.sh
```

Or run manually:

```bash
npm install
npm run build:mac
```

The installer appears in `release/Max OS-*.dmg` (`arm64` and `x64`).

## Build in the cloud (no Mac required)

Push this folder to GitHub and run `.github/workflows/build-mac-dmg.yml` (**Actions → Build Max OS macOS DMG → Run workflow**). Download `Max-OS-macOS-DMG` from the workflow artifacts when it finishes.

## Run locally in development

```bash
npm install
npm start
```
