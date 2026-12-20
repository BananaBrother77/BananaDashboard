# Agent Context

## Stack and commands

- **Tauri 2** app: Rust backend plus vanilla HTML/CSS/JS frontend bundled by **Vite**. It is not Electron; ignore Electron-era names (`preload.js`, `contextBridge`, `window.dashboardAPI`) and any old claim that `meow.js` does not exist; it is now the frontend entry.
- `npm ci`, then `npm run tauri dev` (Tauri runs `npm run dev` through `beforeDevCommand`; Vite serves `http://127.0.0.1:1430` with `strictPort`). `npm run build` writes `dist/`, which `npm run tauri build` bundles via `frontendDist: "../dist"` into `src-tauri/target/release/bundle/`.
- No test, lint, typecheck, or CI workflow is configured. Formatting is Prettier for JS/CSS/HTML/JSON/MD (`npm run format`, check with `npm run format:check`, config in `.prettierrc.json`) and rustfmt for Rust (`cargo fmt` from `src-tauri/`). Verify with `npm run build` for the frontend and `cargo check` from `src-tauri/` for Rust; run the app for behavior.
- `src-tauri/Cargo.toml` uses Rust edition 2024 and `rust-version = "1.90"`, so an older toolchain will fail.
- `dist/` is generated Vite output (`vite.config.js`: root `src`, outDir `../dist`) and is gitignored. Edit `src/`, never `dist/`.

## Wiring

- `src/index.html` loads `src/assets/js/meow.js` as the single ES-module entry. It imports feature modules and calls their init functions; a module not reachable from that import graph is dead. Some modules self-start on import; others export an `init` that `meow.js` or `app.js` calls.
- `src-tauri/src/main.rs` calls `bananadashboard_lib::run()` in `lib.rs`. A new Rust command must be added to `tauri::generate_handler![...]` and wrapped in `src/assets/js/api.js` before JS can call it.
- Most command structs use `#[serde(rename_all = "camelCase")]`; JS reads camelCase fields. `network.rs` is the exception: its structs have no rename, so JS reads `iface`, `type`, `internal`, `operstate`, `ip4`, `ip6`, `mac`, `netmask`, `speed`, `dhcp`, `rx_sec`, `tx_sec`.
- `api.js` reads `window.__TAURI__` (enabled by `withGlobalTauri`) and throws at import time outside Tauri; opening `index.html` in a browser or running Vite alone does not work. Window calls (`setTitle`, maximize/unmaximize) also need permissions in `src-tauri/capabilities/default.json`.
- Lucide icons are explicit in `src/assets/js/icons.js`: import each icon and add it to the `icons` map, or `data-lucide="..."` renders nothing. Call `renderIcons()` after injecting dynamic HTML.
- CSS files live in `src/assets/css/` and are linked individually from `src/index.html`; a new stylesheet needs a `<link>` there. Poppins comes from `@fontsource/poppins` imports in `style.css`, and Chart.js/Lucide are npm dependencies bundled by Vite, not CDNs. The README is also stale about `<script>`-tag wiring and `frontendDist: src`; trust this file and `tauri.conf.json`.
- Static text uses `data-i18n` keys; dynamic text uses `getTranslation(key)` from `translations.js`. Keys exist for `en` and `de` in one file; add new keys to both.
- UI state lives in renderer `localStorage` under `banana-*` keys (theme, mode, radius, language, privacy, maximize, hidden tabs/panels, renames, refresh config). Window-level effects must go through `api.js` plus a capability.
- Resources, Network, and Battery are tab-gated by `app.js`: its `tabs` map calls `init()` when the tab opens and `destroy()` on leave. A new live tab needs `active`, `init()`, `destroy()` and registration in that map. Only the Overview fetch (`loadSystemInfo`) runs at boot; nothing polls until a tab opens.

## Current implementation state

- Working: Overview and "More Info" (`system.rs`), Resources (`resources.rs`), Network (`network.rs`), and Battery (`battery.rs`).
- Network uses `netdev` for interfaces/gateway/stats and shells out on Linux to `ip -o route` (DHCP detection), `ping -c 1 -W 1 8.8.8.8` (latency, cached 30s), and `iw dev <iface> link` (Wi-Fi link speed). `get_network_status` is async via `spawn_blocking`; traffic rates come from a static `RATE_SAMPLES` map, so the first poll returns null rates.
- Battery uses the `battery` crate and returns `Err("No battery")` when none exists; the frontend only calls it when the Battery tab opens, so the rest of the app works on desktops without a battery.
- Processes, Startup, and Files are HTML placeholders. The updater's tab/settings navigation works, but its check/install backend block is commented and `api.js` has no update methods, so the Updates panel is inert.
- Bundle icons in `tauri.conf.json` are `src/assets/icons/*.png` plus `src/assets/icon.ico`; there is no `.icns` and no `src-tauri/icons/`. `src-tauri/gen/schemas` is generated for capability autocomplete and gitignored.

## Packaging

- Tracked AUR files are `packaging/PKGBUILD`, `packaging/.SRCINFO`, `bananadashboard.desktop`, and `bananadashboard.png`. Built artifacts (`packaging/bananadashboard`, `packaging/pkg/`, `packaging/src/`, `packaging/*.pkg.tar.zst`) are gitignored.
- Versions currently disagree (`package.json` 0.1.0 vs `Cargo.toml`/`tauri.conf.json` 0.3.0 vs `PKGBUILD`/`.SRCINFO` 0.1.0). On release, sync all five and rebuild the prebuilt binary.

## Working style

- Never use em dashes in project writing unless the user explicitly allows it. Use a colon, comma, parentheses, or rewrite the sentence instead; this applies to docs, comments, and commit messages.
- Make only the edits the user explicitly requests. Preserve surrounding code, field definitions, data sources, and logic. Treat a short instruction such as “apply” as approval for the specific change just discussed. Ask before expanding its scope.
- **General research and syntax.** When the user asks how a method, API, language feature, or concept works, search for it and explain it directly and concisely in general terms. Give the exact syntax or call shape where applicable, explain what it returns or changes, and show a small, neutral example independent of the project. Include the method names and punctuation the user needs. Answer the specific question in the response so the user can get the information without having to sift through the sources.
- **Project guidance.** For larger, more complex features or bugs that offer a meaningful learning opportunity, start by asking how they would approach the task. Let them propose and try their own solution. Guide them in small steps with focused questions, hints, and explanations of the relevant files, APIs, or language features. Point them to the concrete tool or method they may be missing, then let them decide how to use it. Answer basic HTML and CSS styling questions directly. When reviewing their approach or code, explain your findings directly and give the next useful hint while leaving the implementation decisions to them.
- **Project edits.** Write project implementation code only when the user has described the exact implementation they want and explicitly asks you to apply it. Ordinary HTML/CSS edits and purely repetitive JS/Rust edits, such as adding similar variables or wiring an established pattern, are allowed when explicitly requested and require no new implementation decisions. Keep every edit within the requested scope.
