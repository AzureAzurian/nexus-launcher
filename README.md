# NEXUS Launcher

An independent PC game launcher built with a web frontend and a native desktop shell powered by **Tauri 2** and **Rust**.

## Current version

**0.2.1** — maintenance release focused on frontend reliability, UI polish, and correcting the Tauri project structure.

## Current functionality

- Library, Profiles, and Customize views
- Local profile persistence
- Editable display name, biography, and accent colour
- Unsaved-changes confirmation
- Responsive frontend layout

Game installation, library discovery, and launching are not implemented yet.

## Technology

- HTML, CSS, and JavaScript — frontend
- Vite — frontend development and production build
- Tauri 2 and Rust — native desktop application

## Development prerequisites

- Node.js and npm
- Rust toolchain
- Microsoft C++ Build Tools and the Windows SDK (for Windows desktop builds)

## Run the frontend

```bash
npm install
npm run dev
```

## Run the Tauri desktop application

```bash
npm run tauri dev
```

## Build

```bash
npm run build
npm run tauri build
```

A successful browser test does not replace a native Tauri build test. Windows packaging and runtime behaviour still need to be verified on a Windows build environment.

## Planned work

- Add games manually
- Launch installed games
- Search and filter the library
- Favorites and additional settings
- Future storefront and platform integrations
