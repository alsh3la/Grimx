# Building GrimX

GrimX is an Electron app. You can run it from source, build an installer for your own computer, or make a signed release. **Windows is the main target right now**, so it comes first below.

## Windows: the quick way

You don't need anything installed to get a Windows build. Every push to `main` builds the installer on GitHub's Windows machines:

1. Open the repo's [**Actions** tab](https://github.com/alsh3la/Grimx/actions/workflows/windows.yml) and pick the newest green **Windows build** run.
2. Under **Artifacts**, download **GrimX-windows-x64** and unzip it.
3. Run `GrimX-<version>-win-x64.exe`. It installs for your user only (no admin prompt) and adds Start menu and desktop shortcuts.
4. SmartScreen will warn because the installer isn't code-signed: choose **More info → Run anyway**.

You can also start a build by hand from that page with **Run workflow**.

## Windows: build on your own PC

1. Install [Node.js 24 LTS](https://nodejs.org) (the Windows installer is fine) and [Git for Windows](https://git-scm.com/download/win).
2. In PowerShell:
   ```powershell
   git clone https://github.com/alsh3la/Grimx.git
   cd Grimx
   npm ci
   npm start            # run GrimX from source
   npm run dist:win     # build the installer
   ```
3. The installer is `dist\GrimX-<version>-win-x64.exe`. For a quick check without an installer, run `npm run dist:win -- --dir` and open `dist\win-unpacked\GrimX.exe`.

To uninstall, use **Settings → Apps → Installed apps → GrimX**. Your sign-in and settings live in `%APPDATA%\Grim`; delete that folder for a completely fresh start.

## Windows: releases and auto-update

1. Raise `version` in `package.json` (for example 0.5.0 → 0.5.1) and merge that change into `main`.
2. The **Windows build** workflow builds the installer and uploads it, with `latest.yml`, to a **draft** release named after the version.
3. Open [Releases](https://github.com/alsh3la/Grimx/releases), check the draft and press **Publish**.

Installed copies of GrimX check for a newer published release every 4 hours (or right away with **Check for updates → Check now**), download it in the background and offer to restart. Until you publish, the draft keeps updating with each merge to `main`; after you publish, that version is left alone, so raise the version for the next release.

---

The rest of this file covers every platform.

## What you need

| | Windows 10/11 | macOS | Linux |
| --- | --- | --- | --- |
| Node.js | 24 (22 works) | 24 (22 works) | 24 (22 works) |
| Git | yes | yes | yes |
| Extra | nothing | Xcode Command Line Tools (`xcode-select --install`) | nothing |

Check your versions with `node -v` and `npm -v`. You can get Node from [nodejs.org](https://nodejs.org) or a version manager such as `nvm` or `fnm`.

## 1. Get the code and install

```sh
git clone https://github.com/alsh3la/Grimx.git
cd Grimx
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`. Use `npm install` only if you want to change dependencies.

## 2. Run from source

```sh
npm start
```

A GrimX window opens on x.com. Sign in as usual. Clean dark mode is on from the first launch, and **GrimX → Customize…** (Cmd/Ctrl+,) opens the Customization window.

Updates are never checked when running from source.

Useful variants:

```sh
npm run dev                          # same, with Chrome DevTools remote debugging on port 9222
EXITER_PERF=1 npm start              # prints launch and navigation timings to the terminal
EXITER_OPEN_SETTINGS=1 npm start     # opens the Customization window at launch
```

On Windows PowerShell, set a variable first: `$env:EXITER_PERF=1; npm start`.

## 3. Build an installer for your computer

These builds are **unsigned**. They are for you to use and test, not to share widely. Everything is written to `dist/`.

| Run on | Command | You get |
| --- | --- | --- |
| Windows | `npm run dist:win` | `GrimX-<version>-win-x64.exe` installer |
| macOS | `npm run dist:mac` | `GrimX-<version>-mac-universal.dmg` and `.zip` (Apple Silicon + Intel) |
| Linux | `npm run dist:linux` | `GrimX-<version>-linux-x86_64.AppImage` and `GrimX-<version>-linux-amd64.deb` |

For a quick check without making an installer, add `-- --dir` (for example `npm run dist:linux -- --dir`). That writes only the unpacked app, such as `dist/linux-unpacked/grim` or `dist/mac-universal/GrimX.app`.

Build the Windows installer on Windows (or let GitHub Actions do it). Building it on Linux needs Wine for the last installer step.

### Opening an unsigned build

- **macOS:** Gatekeeper blocks unsigned apps. Right-click **GrimX.app → Open**, then **Open** again. If macOS says the app "is damaged", run `xattr -cr /Applications/GrimX.app` once.
- **Windows:** SmartScreen warns about an unknown publisher. Choose **More info → Run anyway**.
- **Linux:** `chmod +x GrimX-*.AppImage` and run it, or install the deb with `sudo apt install ./GrimX-*.deb`.

## 4. Signed releases (optional)

You only need this to publish builds that other people can open without warnings and that update themselves. You need three things that are **never** stored in the repo:

1. **Apple Developer ID Application certificate** in your login keychain (paid Apple Developer account).
2. **App Store Connect API key** for notarization, described in `~/.appstoreconnect/publish.env`:
   ```sh
   APP_STORE_CONNECT_API_KEY_ID=...
   APP_STORE_CONNECT_ISSUER_ID=...
   APP_STORE_CONNECT_API_KEY_PATH=/path/to/AuthKey_XXXX.p8
   APPLE_TEAM_ID=...            # your 10-character team ID
   ```
3. **Your own Sparkle EdDSA key** for macOS updates. Generate it with Sparkle's `generate_keys` tool (in `node_modules/electron-sparkle/dist/Sparkle-*.zip`, under `bin/`). It saves the private key in your keychain and prints the public key. Put that public key in `package.json` as `build.mac.extendInfo.SUPublicEDKey`.

   > The `SUPublicEDKey` currently in `package.json` belongs to the original Exiter author. Until you replace it, macOS update checks will fail safely and nothing will install.

Then:

```sh
scripts/release-mac.sh                 # build, sign, notarize and staple the macOS app and dmg
scripts/release-mac.sh --no-notarize   # sign only (faster; other Macs will still warn)
scripts/build-other.sh                 # Windows and Linux installers
scripts/publish-release.sh notes.md    # appcast, checksums and a GitHub release on alsh3la/Grimx
```

`publish-release.sh` needs the GitHub CLI (`gh`) signed in with access to the repo. Windows builds stay unsigned unless you add a Windows code-signing certificate.

## Tests

```sh
npm test
```

This drives the real app against x.com, so it needs a network connection and a signed-in X session.

## Troubleshooting

- **`npm start` says "Electron failed to install correctly"**: run `node node_modules/electron/install.js`, then try again.
- **The build stops at "downloading electron"**: electron-builder downloads Electron from GitHub. Check your connection or proxy, then run the command again.
- **Windows: `npm` or `node` isn't recognised**: close and reopen PowerShell after installing Node.
- **Windows: the installer is blocked by antivirus**: unsigned installers are sometimes flagged. Use the `win-unpacked` build or add an exception.
- **I want to start over**: delete `node_modules` and `dist`, then run `npm ci` again.
