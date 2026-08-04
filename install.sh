#!/usr/bin/env bash
#
# One-shot installer for the FakeVoiceState Vencord userplugin (Linux / macOS).
#
# Clones Vencord if needed, drops this plugin into src/userplugins, builds, and
# creates the dist/package.json that Vesktop requires but `pnpm build` omits.
#
# Usage:  ./install.sh [path-to-vencord-checkout]

set -euo pipefail

PLUGIN_NAME="fakeVoiceState"
PLUGIN_SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENCORD_DIR="${1:-$HOME/Vencord}"

info() { printf '\033[1;34m==>\033[0m %s\n' "$1"; }
fail() { printf '\033[1;31mError:\033[0m %s\n' "$1" >&2; exit 1; }

for cmd in git node pnpm; do
    command -v "$cmd" >/dev/null 2>&1 || fail "'$cmd' is not installed. See the README for prerequisites."
done

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 22 ] || fail "Node.js 22+ required, found $(node -v)."

if [ ! -d "$VENCORD_DIR" ]; then
    info "Cloning Vencord into $VENCORD_DIR"
    git clone --depth 1 https://github.com/Vendicated/Vencord "$VENCORD_DIR"
fi

[ -f "$VENCORD_DIR/package.json" ] || fail "$VENCORD_DIR does not look like a Vencord checkout."

info "Installing dependencies"
(cd "$VENCORD_DIR" && pnpm install --frozen-lockfile)

TARGET="$VENCORD_DIR/src/userplugins/$PLUGIN_NAME"
if [ "$PLUGIN_SRC" != "$TARGET" ]; then
    info "Copying plugin into src/userplugins/$PLUGIN_NAME"
    mkdir -p "$(dirname "$TARGET")"
    rm -rf "$TARGET"
    mkdir -p "$TARGET"
    # Copy every tracked file except the installers and VCS/build noise. Listing
    # names explicitly here would silently drop anything added later.
    for path in "$PLUGIN_SRC"/*; do
        name="$(basename "$path")"
        case "$name" in
            install.sh|install.ps1|.git|node_modules) continue ;;
        esac
        [ -f "$path" ] && cp "$path" "$TARGET/"
    done
fi

info "Building Vencord"
(cd "$VENCORD_DIR" && pnpm build)

# Vesktop's isValidVencordInstall() requires package.json alongside the four
# vencordDesktop* files; pnpm build does not emit it, so without this Vesktop
# silently replaces the whole dist with a stock download and the plugin vanishes.
printf '{}' > "$VENCORD_DIR/dist/package.json"
info "Wrote dist/package.json (required by Vesktop)"

cat <<EOF

$(printf '\033[1;32mDone.\033[0m') Build is at: $VENCORD_DIR/dist

Next steps:
  Vesktop  - Settings -> Developer Options -> Vencord Location -> Change
             -> select: $VENCORD_DIR/dist
             then FULLY restart Vesktop.
  Discord  - run: cd "$VENCORD_DIR" && pnpm inject

Then enable "FakeVoiceState" in Vencord -> Plugins and restart once more so the
account-panel button gets injected.
EOF
