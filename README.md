# Max OS

A React + Vite + Express web rewrite of Max OS, preserving its calm dark ember visual theme, voices, safety rules, Max Studio, Max Browser, Code workspace, Vault, Notes, Usage, Diagnostics, and Capability Observer.

## Features Ported

- **Orb Home & Onboarding**: Privacy disclosure, 5 voices (`Zeus`, `Achilles`, `Morpheus`, `Kiara`, `Sapphire`) with bundled `.m4a` audio previews, animated Ember Orb canvas, English/Filipino/Taglish greetings, voice input (Web Speech API) + text chat, captions, and Take over/Resume controls.
- **Safety Layer**: Deterministic `SafetyGuard` rules (`src/core/safetyRules.ts`) and `ConfirmationBroker` (`src/core/confirmationBroker.ts`) with 30 s expiry, explicit English/Tagalog yes/no matching, and on-screen Approve taps for payments.
- **Max Studio**: Reuses the bundled offline renderer (`/studio/index.html`) for drawings, interactive Three.js 3D scenes (with GLB export), documents, spreadsheets with a full ported formula evaluator (`src/core/formula.ts`), and slides. Includes Undo/Redo, photo import, PNG/GLB/JSON export, and AI creation.
- **Max Browser**: Multi-tab browser view with DuckDuckGo search normalization, sensitive-domain privacy banner, and local history.
- **Max Studio · Code**: Project switcher, file editor with line numbers, sandboxed live web preview, ZIP export, and AI web app generation.
- **Max Vault**: Local password entries with RFC-4180 CSV importer (Chrome, Bitwarden, 1Password, LastPass, Samsung Pass). Never sent to any model.
- **Max remembers (Notes)**: Local notes with secret-detection rejection for passwords, OTPs, cards, and account numbers.
- **Settings, Usage, Diagnostics, Brains & Observer**: Full settings controls, token/cost estimates, redacted action ledger with p50/p90 speed metrics, and the locked developer Capability Observer.

## Development

```sh
npm install
npm run dev
```

The server listens on port `3000` (`0.0.0.0`) and reads `GEMINI_API_KEY` from the server environment.

## Notes & Limitations

- Android-only OS capabilities (Accessibility Service phone control, Shizuku power input, Termux/OpenCode gateway, offline sherpa-onnx wake word, Android Keystore, BiometricPrompt, Gmail PKCE OAuth, and OOXML/PDF binary writers) are stubbed or adapted for browser constraints.