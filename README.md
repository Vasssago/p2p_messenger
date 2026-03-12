# P2P Messenger (Tauri + React + TypeScript)

Desktop P2P messenger with E2EE-ready core logic, local encrypted history, and Tauri backend.

## Install Guide

- See full Windows install and EXE build steps in [INSTALL.md](INSTALL.md).
- See Build -> Sign EXE -> Release pipeline in [SIGNING_PIPELINE.md](SIGNING_PIPELINE.md).

## Implemented

- React + TypeScript + Redux UI with three screens:
  - chat list
  - chat dialog
  - settings
- Dark-only interface (Windows-oriented)
- Invite links containing public key and signaling payload
- Group size limit: 3 users
- Message cap per chat: 10000
- IndexedDB local storage with encrypted payloads
- History lazy loading during scroll
- Chunk-based file transfer with 30 MB limit and progress bar
- Message statuses: sent, delivered, read
- Typing indicator
- Notification and sound hooks
- Reconnect flow (new invite link or clear history)
- Bandwidth limiting (Kbps) for file transfer
- WebRTC utilities without central servers (manual signaling)
- Tauri backend commands for logging/debug and tray behavior
- Tauri CSP and updater configuration (GitHub endpoint placeholder)

## Tests

Vitest test suite validates:

- cryptography helpers and key confirmation code
- invite encoding/decoding
- limits for group/messages/files/database
- lazy loading of history
- chunked file transfer behavior
- message status transitions
- Redux chat slice constraints

Run tests:

```bash
npm run test:run
```

## Run Frontend

```bash
npm install
npm run dev
```

## Build Frontend

```bash
npm run build
```

## Run Desktop (Tauri)

```bash
npm run tauri:dev
```

## Important Setup Notes

- Replace updater endpoint in [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) with your real GitHub releases feed.
- If `cargo` is not installed, install Rust toolchain first.
- Tray and updater behavior rely on native desktop runtime (not plain browser mode).
