<div align="center">

<h1>🎙️ Fake Mute / Fake Deafen</h1>

<p>
  A Vencord plugin that shows you as <b>muted</b> in a Discord voice channel while you keep talking and listening
  <br>
    <b>🇬🇧 English</b>
    ·
    <a href="README.ru.md">🇷🇺 Русский</a>
</p>

</div>
<br>

## ✨ Features

- 🎭 Fake mute and fake deafen — separately or together
- 🔊 Your real mic and audio are never touched, only what others see changes
- 🖱️ A button right next to the stock mute and deafen buttons
- ⌨️ Keyboard shortcut (`Ctrl+Shift+K` by default)
- 🚀 One-command install on Windows, macOS and Linux
- 🔌 Survives Discord reconnects — the state cannot silently fall off

&nbsp;

## ⚙️ How it works

The plugin intercepts the outgoing `VOICE_STATE_UPDATE` gateway packet (opcode 4) and rewrites the `self_mute` / `self_deaf` flags in it.

Your microphone and audio output are never touched — only what the server is told about them, and therefore what everyone else sees. You keep talking and hearing while a muted icon sits next to your name for everyone.

Faking at the gateway level is more durable than patching the client's mute functions, which is what most plugins of this kind do: the packet format is part of Discord's API and changes rarely, while the client's internals are reshuffled on every build.

&nbsp;

## ⚡️ Quick start

Vencord plugins are compiled together with Vencord itself — there is no drop-in plugin file. The script does everything: fetches Vencord, adds the plugin, builds it.

You need [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/) 22+ and [pnpm](https://pnpm.io/installation).

### Linux / macOS

```sh
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen
cd vencord-fake-mute-deafen
./install.sh
```

### Windows (PowerShell)

```powershell
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen
cd vencord-fake-mute-deafen
.\install.ps1
```

> [!TIP]
> If PowerShell refuses to run the script, Windows is blocking unsigned scripts.
> Allow them for this session: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`

Vencord goes to `~/Vencord` by default (`%USERPROFILE%\Vencord` on Windows). If you already have it, or want it elsewhere, pass the path as an argument:

```sh
./install.sh ~/dev/Vencord
```
```powershell
.\install.ps1 -VencordDir "$env:USERPROFILE\dev\Vencord"
```

&nbsp;

## 🔗 Pointing your client at the build

- **Vesktop** — Settings → Developer Options → Vencord Location → *Change* → select the `dist` folder inside Vencord → fully restart Vesktop
- **Stock Discord** — run `pnpm inject` in the Vencord folder

Then enable **FakeVoiceState** in Vencord → Plugins and restart the client once more: the button is injected at startup.

&nbsp;

## 🎛️ Usage

Click the button next to the mute and deafen buttons, or press the keybind. While the fake state is active the icon turns red and gets a strike-through.

### Settings

| Setting | Default | What it does |
|---|---|---|
| 🎤 Fake Mute | on | Report yourself as muted |
| 🎧 Fake Deafen | on | Report yourself as deafened (implies muted, as in the real client) |
| 🖱️ Show button | on | Button in the account panel (needs a restart) |
| ⌨️ Enable keybind | on | Enable the keyboard shortcut |
| 🔑 Keybind | `Ctrl+Shift+K` | The shortcut |
| 💬 Show toasts | on | Toast on every toggle |
| ↩️ Reset on stop | on | Restore your real state when the plugin is disabled |

> [!WARNING]
> Do not bind `Ctrl+Shift+M` or `Ctrl+Shift+D` — those are Discord's own shortcuts.
> It handles them natively before the event reaches the page, so they cannot be intercepted.
> A single press would toggle the plugin **and** flip your real microphone.

&nbsp;

## 🔄 Updating

To update the plugin, pull it and re-run the script from the plugin folder:

```sh
git pull && ./install.sh
```

To update Vencord itself as well, pull it separately first — the script does not
touch an existing Vencord checkout:

```sh
git -C ~/Vencord pull
```

<details>
<summary>Installing and updating manually</summary>

```sh
git clone https://github.com/Vendicated/Vencord
cd Vencord
pnpm install --frozen-lockfile

# add the plugin
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen src/userplugins/fakeVoiceState

pnpm build
echo '{}' > dist/package.json
```

To update, pull both repositories — Vencord in its own folder and the plugin in
`src/userplugins/fakeVoiceState` — then rebuild:

```sh
git pull
git -C src/userplugins/fakeVoiceState pull
pnpm install --frozen-lockfile
pnpm build
echo '{}' > dist/package.json
```

</details>

> [!IMPORTANT]
> Vesktop only accepts a Vencord folder if it contains `package.json` **and** all four `vencordDesktop*` files.
> `pnpm build` does **not** create `package.json` — without it Vesktop replaces the whole `dist` with a stock download and the plugin silently disappears.
> The install scripts create that file for you.

&nbsp;

## ⚠️ Things to know

> [!CAUTION]
> Faking a deafened state is widely read as deceiving the people you are talking to, and some servers ban for it. Your call.

Discord can change its internal module shapes at any time. The account-panel button is injected via a patch against minified code and may stop appearing after an update — the keybind will keep working.

&nbsp;

## 📄 License

GPL-3.0-or-later, same as [Vencord](https://github.com/Vendicated/Vencord) itself.
