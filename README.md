# BananaDashboard

BananaDashboard is a free desktop app for Windows and Linux. It brings system information, live resource usage, network activity, and battery status together in one window.

![BananaDashboard System Overview showing the operating system, processor, graphics, and memory](docs/images/bananadashboard-overview.png)

## What you get

- **System Overview**: user, hostname, OS, kernel, CPU model and core count, GPU, and total RAM. Expand **More Info** for uptime, shell, desktop environment, and terminal.
- **Resources**: live CPU, GPU (where available), temperature, RAM, and disk summaries, plus rolling CPU, GPU, RAM, and storage charts.
- **Network**: current download/upload speed, IPv4/IPv6 address, MAC address, gateway, latency, netmask, DHCP status, and link type, with a list of all interfaces.
- **Battery**: charge level, charging state, and time remaining or time to full on laptops.
- **Settings**: colour themes (including a custom accent colour), dark/light/OLED modes, border radius, English/German, per-section refresh rates, start maximized, and privacy mode.
- **Updates**: check for new versions in Settings and install updates from the AppImage or Windows build.
- **Make it yours**: right-click a sidebar tab to rename or hide it, right-click a panel to hide it, and restore everything from Settings. Press `Ctrl+B` (or `Cmd+B`) to collapse the sidebar.

## Not built yet

- **Process Manager**, **Startup Apps**, and **File Manager** are visible placeholders.

## Install

Download BananaDashboard from [GitHub Releases](https://github.com/BananaBrother77/BananaDashboard/releases/latest).

- **Windows** users can download and run the `.exe` installer.
- **Linux** users can download an `.AppImage` or install the `.deb` package on Debian-based distributions.

On Arch Linux, you can also install `bananadashboard-bin` from the AUR:

```sh
yay -S bananadashboard-bin
```

## Using BananaDashboard

Most sections refresh every 2 seconds by default. In **Settings → Refresh Rate**, you can change the default or set separate rates for Resources, Network, and Battery.

Privacy mode hides values such as IP and MAC addresses until you click them.

## Bug reports and feedback

Report bugs through [GitHub Issues](https://github.com/BananaBrother77/BananaDashboard/issues) or the [feedback form](http://bananabrother77.dev/feedback).

This repository hosts test builds. The project will move to the [main BananaDashboard repository](https://github.com/BananaBrother77/BananaDashboard) when testing is complete.

## Build from source

### Requirements

- Node.js and npm
- Rust 1.90 or newer
- [Tauri 2 system dependencies](https://v2.tauri.app/start/prerequisites/) for your platform

### Run and build

```sh
npm ci
npm run tauri dev
```

To build installable bundles, run `npm run tauri build`.

Bundles are written to `src-tauri/target/release/bundle/`. See [AGENTS.md](AGENTS.md) for project structure, verification, and formatting commands.

## Contributing and license

Pull requests are welcome. See [Contributing](CONTRIBUTING.md) for how to submit changes and the [BananaDashboard License](LICENSE) for use and redistribution terms.
