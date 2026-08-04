# Fake Mute / Fake Deafen for Vencord

**English** · [Русский](README.ru.md)

A Vencord userplugin that makes you appear muted and/or deafened to everyone
else in a Discord voice channel while you can still speak and hear normally.

It works by intercepting the outgoing gateway `VOICE_STATE_UPDATE` (opcode 4)
and rewriting the `self_mute` / `self_deaf` flags, so your real microphone and
audio output are never touched — only what the server (and therefore everyone
else) is told about them.

## Usage

- Click the extra button next to the mute/deafen buttons in the account panel, or
- press the keybind (default `Ctrl+Shift+K`, configurable in the plugin settings).

The icon turns red and gets a strike-through while the fake state is active.

### Settings

| Setting | Default | Meaning |
|---|---|---|
| Fake Mute | on | Report yourself as muted |
| Fake Deafen | on | Report yourself as deafened (implies muted, as in the real client) |
| Show button | on | Show the toggle in the account panel (needs a restart) |
| Enable keybind | on | Enable the keyboard shortcut |
| Keybind | `Ctrl+Shift+K` | The shortcut. **Avoid `Ctrl+Shift+M` and `Ctrl+Shift+D`** — Discord handles those natively before the page sees them, so binding one would toggle this plugin *and* flip your real mic in a single press. |
| Show toasts | on | Toast on every toggle |
| Reset on stop | on | Push your real voice state back out when the plugin is disabled |

## Installing

Vencord userplugins are **compile-time**: there is no drop-in plugin file and no
plugin store. You must build Vencord from source. This is the same on Windows,
macOS and Linux.

### Prerequisites

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/) 22 or newer
- [pnpm](https://pnpm.io/installation) — `npm i -g pnpm` (do not use npm or yarn to build)

### Option A: install script (recommended)

The scripts clone Vencord if you do not have it, copy the plugin in, install
dependencies, build, and write the `dist/package.json` that Vesktop needs.

**Linux / macOS**

```sh
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen
cd vencord-fake-mute-deafen
./install.sh
```

**Windows** (PowerShell)

```powershell
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen
cd vencord-fake-mute-deafen
.\install.ps1
```

By default Vencord is placed in `~/Vencord` (`%USERPROFILE%\Vencord` on Windows).
To use an existing checkout, or a different location, pass it as an argument:

```sh
./install.sh ~/dev/Vencord
```
```powershell
.\install.ps1 -VencordDir "$env:USERPROFILE\dev\Vencord"
```

The script checks for git/node/pnpm and the Node version up front, and stops with
an explanation rather than half-installing. It prints the exact next steps when
it finishes.

> If PowerShell refuses to run the script, Windows is blocking unsigned scripts.
> Either allow it for this one session:
> `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`
> or run it directly: `powershell -ExecutionPolicy Bypass -File .\install.ps1`

### Option B: manual

```sh
git clone https://github.com/Vendicated/Vencord
cd Vencord
pnpm install --frozen-lockfile

# add this plugin
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen src/userplugins/fakeVoiceState

pnpm build
```

Then create the file Vesktop requires (see the note below); `pnpm build` does not
write it:

```sh
echo '{}' > dist/package.json
```

### Pointing your client at the build

- **Vesktop** — Settings → Vencord Location (under Developer Options) → *Change* →
  select the `dist` folder inside your Vencord clone → fully restart Vesktop.
- **Stock Discord desktop app** — run `pnpm inject` and follow the installer.

Finally enable *FakeVoiceState* in Vencord → Plugins and restart the client once
(the account-panel button is injected at startup).

### Rebuilding after an update

Re-running the install script does the whole update:

```sh
git pull && ./install.sh
```

Or manually, from the Vencord folder:

```sh
git pull
pnpm install --frozen-lockfile
pnpm build
echo '{}' > dist/package.json
```

Restart the client afterwards.

> **Vesktop gotcha:** Vesktop only accepts a custom Vencord folder if it contains
> `package.json` *and* all four `vencordDesktop*` files. `pnpm build` does **not**
> create `package.json`, so if it is missing Vesktop treats the folder as invalid
> and replaces the whole `dist` with a stock download — your plugin silently
> disappears. The install scripts handle this for you.

## Caveats

- Faking a deafened state is widely read as deceiving the people you are talking
  to, and some servers ban for it. Your call.
- Discord can change its internal module shapes at any time; if the button ever
  stops appearing after a Discord update, the keybind still works.

## License

GPL-3.0-or-later, matching Vencord.
