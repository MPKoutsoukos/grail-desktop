# grail desktop

[![Desktop](https://github.com/MPKoutsoukos/grail-desktop/actions/workflows/desktop.yml/badge.svg)](https://github.com/MPKoutsoukos/grail-desktop/actions/workflows/desktop.yml)

The Windows and Linux version of [grail](https://github.com/MPKoutsoukos/grail), a local-first notebook. Notes
are plain Markdown files in a folder you choose, in the same format as the Android app. There's no account, no
ads and no tracking.

<img src="docs/screenshot.png" width="800" alt="grail on the desktop: sidebar with tags, the list of notes, and the open note">

## Download

Get the latest build from the [Releases page](https://github.com/MPKoutsoukos/grail-desktop/releases/latest):

- **Windows:** `-windows-setup.exe` or `.msi`
- **Linux:** `.deb` or `.AppImage`

The Windows installer isn't code-signed yet, so SmartScreen may warn about it. Choose **More info → Run anyway**.

Website: [grailnotebook.com](https://grailnotebook.com)

## Features

- Three-pane layout: sidebar, note list, open note.
- **Read** stitches dated notes into one continuous text; every `#tag` gets its own read.
- Tags and saved queries, drawings, pictures and tables, a dark and a light theme.
- Keyboard shortcuts (press **?** for the list) and native context menus.
- Soft delete: deleted notes get a `#deleted` tag and can be restored.
- The notes folder defaults to `Documents\grail`. Put it in a synced folder (Dropbox, OneDrive, etc.) if you want
  a copy online; grail itself doesn't sync.

## Privacy

Notes stay in your folder. The app goes online only to fetch a link preview you asked for. Full policy:
[grailnotebook.com/privacy](https://grailnotebook.com/privacy/).

## Build

Requires Node 22+ and stable Rust. On Linux also `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`,
`librsvg2-dev` and `patchelf`.

```sh
git clone --recurse-submodules https://github.com/MPKoutsoukos/grail-desktop.git
cd grail-desktop
npm ci
npx tauri dev          # run the app
npx tauri build        # installers in src-tauri/target/release/bundle
```

Set `APP_ENV=dev`, `qa` or `staging` before building to name the app for that environment.

## How it relates to the Android repo

`grail/` is the grail repo as a git submodule; the app uses its shared core (`grail/packages/core`), so both
apps read and write the same files. Every push to `dev`, `qa`, `staging` or `main` in grail builds the APK, then
moves this repo's submodule to that commit on the same branch and writes the version and build number into
`mirror.json`. That commit triggers the [desktop pipeline](.github/workflows/desktop.yml), which builds Windows
and Linux installers. Builds from `main` go to the Releases page; the other branches install as separate apps
(`com.grailnotebook.desktop.dev`, `.qa`, `.staging`).

## Repository layout

```
src/          the app (React + Vite): screens, editor, drawing canvas, Read layouts
src-tauri/    the native shell (Tauri 2)
grail/        the grail repo (submodule): the shared core
mirror.json   the APK version and build this mirrors (written by CI)
scripts/      licence list generator
```

## License

[GPL-3.0-only](LICENSE). The name and icon are covered separately in [TRADEMARKS.md](TRADEMARKS.md).
Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

Inspired by [a video by Perry Daniels](https://www.youtube.com/watch?v=_QVYfPnNOg4).
