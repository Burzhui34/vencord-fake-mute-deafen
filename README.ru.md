<div align="center">

<h1>🎙️ Fake Mute / Fake Deafen</h1>

<p>
  Vencord-плагин, который показывает вас <b>заглушенным</b> в голосовом канале Discord, пока вы продолжаете говорить и слышать
  <br>
    <a href="README.md">🇬🇧 English</a>
    ·
    <b>🇷🇺 Русский</b>
</p>

</div>
<br>

## ✨ Особенности

- 🎭 Поддельные микрофон и наушники — по отдельности или вместе
- 🔊 Реальные звук и микрофон не трогаются, меняется только то, что видят другие
- 🖱️ Кнопка рядом со штатными кнопками микрофона и наушников
- ⌨️ Сочетание клавиш (по умолчанию `Ctrl+Shift+K`)
- 🚀 Установка одной командой на Windows, macOS и Linux
- 🔌 Переживает переподключение к Discord — состояние не слетает незаметно

&nbsp;

## ⚙️ Как это работает

Плагин перехватывает исходящий пакет `VOICE_STATE_UPDATE` (opcode 4) на шлюзе и подменяет в нём флаги `self_mute` / `self_deaf`.

Микрофон и вывод звука при этом не трогаются вообще — меняется только то, что сообщается серверу, а значит и всем остальным. Поэтому вы продолжаете говорить и слышать, а рядом с вашим именем у всех горит иконка отключённого микрофона.

Подмена на уровне шлюза надёжнее, чем патч функций мьюта в самом клиенте (так сделано в большинстве похожих плагинов): формат пакета — часть API Discord и меняется редко, тогда как внутренности клиента перетасовываются с каждой сборкой.

&nbsp;

## ⚡️ Быстрый старт

Плагины Vencord компилируются вместе с самим Vencord — готового файла, который достаточно куда-то положить, не существует. Скрипт делает всё сам: скачивает Vencord, добавляет плагин, собирает.

Нужны [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/) 22+ и [pnpm](https://pnpm.io/installation).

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
> Если PowerShell отказывается запускать скрипт — Windows блокирует неподписанные скрипты.
> Разрешите их для текущего сеанса: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`

Vencord по умолчанию ставится в `~/Vencord` (на Windows — `%USERPROFILE%\Vencord`). Если он у вас уже есть или нужна другая папка, передайте путь аргументом:

```sh
./install.sh ~/dev/Vencord
```
```powershell
.\install.ps1 -VencordDir "$env:USERPROFILE\dev\Vencord"
```

&nbsp;

## 🔗 Подключение к клиенту

- **Vesktop** — Settings → Developer Options → Vencord Location → *Change* → выбрать папку `dist` внутри Vencord → полностью перезапустить Vesktop
- **Обычный Discord** — выполнить `pnpm inject` в папке Vencord

Затем включить **FakeVoiceState** в Vencord → Plugins и перезапустить клиент ещё раз: кнопка встраивается при запуске.

&nbsp;

## 🎛️ Использование

Нажмите кнопку рядом с кнопками микрофона и наушников либо сочетание клавиш. Пока подмена активна, иконка красная и перечёркнутая.

### Настройки

| Настройка | По умолчанию | Что делает |
|---|---|---|
| 🎤 Fake Mute | вкл | Показывать вас заглушенным |
| 🎧 Fake Deafen | вкл | Показывать вас с отключённым звуком (как и в настоящем клиенте, влечёт заглушенный микрофон) |
| 🖱️ Show button | вкл | Кнопка на панели аккаунта (требует перезапуска) |
| ⌨️ Enable keybind | вкл | Включить сочетание клавиш |
| 🔑 Keybind | `Ctrl+Shift+K` | Сочетание клавиш |
| 💬 Show toasts | вкл | Уведомление при каждом переключении |
| ↩️ Reset on stop | вкл | Вернуть настоящее состояние при отключении плагина |

> [!WARNING]
> Не назначайте `Ctrl+Shift+M` и `Ctrl+Shift+D` — это штатные сочетания Discord.
> Он обрабатывает их сам, до того как событие дойдёт до страницы, поэтому перехватить их нельзя.
> Одно нажатие переключило бы и плагин, **и** ваш настоящий микрофон.

&nbsp;

## 🔄 Обновление

Чтобы обновить плагин, обновите репозиторий и заново запустите скрипт из папки плагина:

```sh
git pull && ./install.sh
```

Чтобы обновить и сам Vencord, его нужно подтянуть отдельно — скрипт не трогает уже существующую папку Vencord:

```sh
git -C ~/Vencord pull
```

<details>
<summary>Установка и обновление вручную</summary>

```sh
git clone https://github.com/Vendicated/Vencord
cd Vencord
pnpm install --frozen-lockfile

# добавить плагин
git clone https://github.com/Burzhui34/vencord-fake-mute-deafen src/userplugins/fakeVoiceState

pnpm build
echo '{}' > dist/package.json
```

Для обновления нужно подтянуть оба репозитория — Vencord в своей папке и плагин в `src/userplugins/fakeVoiceState`, — а затем пересобрать:

```sh
git pull
git -C src/userplugins/fakeVoiceState pull
pnpm install --frozen-lockfile
pnpm build
echo '{}' > dist/package.json
```

</details>

> [!IMPORTANT]
> Vesktop считает папку с Vencord пригодной, только если в ней есть `package.json` **и** все четыре файла `vencordDesktop*`.
> Команда `pnpm build` файл `package.json` **не создаёт** — без него Vesktop заменит всё содержимое `dist` обычной загруженной сборкой, и плагин молча пропадёт.
> Скрипты установки создают этот файл за вас.

&nbsp;

## ⚠️ О чём стоит знать

> [!CAUTION]
> Поддельное отключение звука обычно воспринимается как обман собеседников, и на некоторых серверах за это банят. Решать вам.

Discord в любой момент может поменять внутреннее устройство своих модулей. Кнопка на панели аккаунта встраивается через патч по минифицированному коду и после очередного обновления может перестать появляться — сочетание клавиш при этом продолжит работать.

&nbsp;

## 📄 Лицензия

GPL-3.0-or-later, как и у самого [Vencord](https://github.com/Vendicated/Vencord).
