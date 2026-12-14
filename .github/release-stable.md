## Requirements

Node.js 20 or newer. Node.js 18 is no longer supported.

## Install or update

**macOS / Linux**

```bash
curl -fsSL https://raw.githubusercontent.com/tvdev-cli/tvdev-cli/main/install.sh | bash
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/tvdev-cli/tvdev-cli/main/install.ps1 | iex
```

**npm**

```bash
npm install -g unified-tvdevelopment-cli
```

Then run `tvdev`. New flags: `tvdev --help`, `tvdev --version` and `tvdev --headless`.

Both installers verify `cli.mjs` against `cli.mjs.sha256` before installing it, and they update a beta installation to the stable release of the same version.

## Supported platforms

| Platform | CLI tools required |
|---|---|
| LG webOS | `@webosose/ares-cli` |
| Samsung Tizen | Tizen Studio (`tizen` + `sdb`) |
| Amazon Fire TV | `adb` |
| Android TV | Android SDK (`adb`, `gradle`, `emulator`) |
