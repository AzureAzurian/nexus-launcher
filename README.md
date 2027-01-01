# NEXUS Launcher

An independent game launcher for Windows, built to bring your PC gaming library together.

## Current Version

**0.2.0 — Tauri 2 foundation**

The existing HTML, CSS and JavaScript interface is configured to run inside a native desktop application powered by Rust and Tauri 2.

## Current Features

- Game library interface (sample data)
- Local profile preview
- Profile customization
- Locally saved profile settings
- Custom accent colour

Online profiles, automatic game detection and store integrations are not implemented yet.

## Technology

- Tauri 2
- Rust
- HTML, CSS and JavaScript
- Vite
- `@tauri-apps/api`

## Development Setup (Windows)

Install Node.js (LTS), Rust using rustup with the MSVC toolchain, Microsoft C++ Build Tools with the Desktop development with C++ workload, and the Microsoft Edge WebView2 Runtime.

Install dependencies:

```bash
npm install
```

Run the desktop application:

```bash
npm run tauri dev
```

Build the frontend:

```bash
npm run build
```

Build the native desktop application:

```bash
npm run tauri build
```

Tauri build output is generated under `src-tauri/target/release/bundle/`.

## Planned Features

- Add games manually
- Launch installed games
- Favorites and game search
- Steam integration
- Epic Games integration
- Ubisoft Connect integration
- Game discovery and store comparisons
- Android version

## Project Status

NEXUS Launcher is in early development. Features and interfaces may change as the project evolves.
