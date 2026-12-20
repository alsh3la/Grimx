# Building Grim

Grim is an Electron app. You can run it from source, build an installer for your own computer, or make a signed release.

## What you need

| | macOS | Windows 10/11 | Linux |
| --- | --- | --- | --- |
| Node.js | 24 (22 works) | 24 (22 works) | 24 (22 works) |
| Git | yes | yes | yes |
| Extra | Xcode Command Line Tools (`xcode-select --install`) | nothing | nothing |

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

A Grim window opens on x.com. Sign in as usual. Clean dark mode is on from the first launch, and **Grim → Customize…** (Cmd/Ctrl+,) opens the Customization window.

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
| macOS | `npm run dist:mac` | `Grim-<version>-mac-universal.dmg` and `.zip` (Apple Silicon + Intel) |
| Windows | `npm run dist:win` | `Grim-<version>-win-x64.exe` installer |
| Linux | `npm run dist:linux` | `Grim-<version>-linux-x86_64.AppImage` and `Grim-<version>-linux-amd64.deb` |

For a quick check without making an installer, add `-- --dir` (for example `npm run dist:linux -- --dir`). That writes only the unpacked app, such as `dist/linux-unpacked/grim` or `dist/mac-universal/Grim.app`.

Windows and Linux installers can also be built from a Mac with `scripts/build-other.sh`.

### Opening an unsigned build

- **macOS:** Gatekeeper blocks unsigned apps. Right-click **Grim.app → Open**, then **Open** again. If macOS says the app "is damaged", run `xattr -cr /Applications/Grim.app` once.
- **Windows:** SmartScreen warns about an unknown publisher. Choose **More info → Run anyway**.
- **Linux:** `chmod +x Grim-*.AppImage` and run it, or install the deb with `sudo apt install ./Grim-*.deb`.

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
- **I want to start over**: delete `node_modules` and `dist`, then run `npm ci` again.
