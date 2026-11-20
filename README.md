# grail desktop

The Windows and Linux version of [grail](https://github.com/MPKoutsoukos/grail), a local-first notebook. Notes
are plain Markdown files in a folder you choose, in the same format as the Android app. There's no account, no
ads and no tracking.

## Download

Get the latest build from the [Releases page](https://github.com/MPKoutsoukos/grail-desktop/releases/latest):

**Download:** the latest version is on the [Releases page](https://github.com/MPKoutsoukos/grail-desktop/releases/latest):
the Windows installer (`-windows-setup.exe`, or the `.msi`) and Linux packages (`.deb`, `.AppImage`).

The Windows installer isn't code-signed yet, so SmartScreen may warn about it. Choose **More info → Run anyway**.

Website: [grailnotebook.com](https://grailnotebook.com)

The same notes and features as the phone, laid out as a desktop app: a **sidebar** (New note, Notes, Read, Tags,
your tags and saved views, Settings), the **list of notes**, and the **open note** beside it, as in Bear or Apple
Notes. Read and Tags use the whole window next to the sidebar. Drawings, pictures, tables, five themes, link
previews when you ask for them, and Settings → About grail with the story, privacy, contact and licences.

- **First start**: a welcome, a five-step illustrated tour, then the home folder (below). Settings → Show the tour
  plays it again.
- **Writing**: notes save as you type; **Save** (Ctrl+S or Ctrl+Enter) saves and closes.
- **Native menus**: right-clicking a note, a tag or a fragment in Read opens the system's own context menu.
- **Shaping the read**: hover a fragment for its actions, or right-click it: edit, move up or down, take it out of
  the read, or delete it. Double-click edits.
- **Keyboard**: press **?** for every shortcut (Ctrl+N new note, Ctrl+F search, Ctrl+1/2/3 Notes/Read/Tags, ↑/↓ in
  the list, J/K and Alt+arrows in Read).
- **Nothing is lost**: deleting moves a note to `#deleted`, hidden everywhere until a search asks for `#deleted`.
  Take the tag out of its text to bring it back; delete it again from there to remove the file for good.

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
