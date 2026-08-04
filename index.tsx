/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import ErrorBoundary from "@components/ErrorBoundary";
import { Microphone } from "@components/Icons";
import definePlugin from "@utils/types";
import { findByPropsLazy, findComponentByCodeLazy, findStoreLazy } from "@webpack";
import { ChannelStore, SelectedChannelStore, Toasts, useEffect, UserStore, useState } from "@webpack/common";

import settings from "./settings";
import managedStyle from "./style.css?managed";

const Button = findComponentByCodeLazy(".GREEN,positionKeyStemOverride:");
const SocketModule = findByPropsLazy("getSocket");
const MediaEngineStore = findByPropsLazy("isMute", "isDeaf");
const VoiceStateStore = findStoreLazy("VoiceStateStore");

/** Gateway opcode for VOICE_STATE_UPDATE. */
const OP_VOICE_STATE_UPDATE = 4;

interface VoiceStatePayload {
    guild_id?: string | null;
    channel_id?: string | null;
    self_mute?: boolean;
    self_deaf?: boolean;
    self_video?: boolean;
    flags?: number;
}

let active = false;
let originalSend: ((op: number, data: any, ...args: any[]) => any) | null = null;
let patchedSocket: any = null;
/** Last payload Discord itself sent, used to rebuild a state update on toggle. */
let lastPayload: VoiceStatePayload | null = null;

const listeners = new Set<(value: boolean) => void>();

function setActive(value: boolean) {
    active = value;
    listeners.forEach(fn => fn(value));
}

/** Subscribe a React component to the current toggle state. */
function useActive() {
    const [value, setValue] = useState(active);

    useEffect(() => {
        listeners.add(setValue);
        setValue(active);
        return () => void listeners.delete(setValue);
    }, []);

    return value;
}

function toast(message: string, type: string) {
    if (!settings.store.showToasts) return;
    Toasts.show(Toasts.create(message, type, { duration: 1500 }));
}

/** Apply the fake flags onto an outgoing voice state payload. */
function applyFakeFlags(data: VoiceStatePayload) {
    const { fakeMute, fakeDeafen } = settings.store;

    // Deafening implies muting on Discord's side; keep the pair coherent so the
    // icon others see matches what the client would normally send.
    if (fakeDeafen) {
        data.self_deaf = true;
        data.self_mute = true;
    } else if (fakeMute) {
        data.self_mute = true;
    }

    return data;
}

/**
 * Push the current (real or faked) voice state to the gateway so other users
 * see the change immediately instead of on the next natural state update.
 */
function resendVoiceState() {
    const socket = SocketModule?.getSocket?.();
    const channelId = SelectedChannelStore?.getVoiceChannelId?.();

    if (!socket || !channelId) return false;

    // Only send once the gateway is actually up; otherwise the payload is
    // dropped and the user is left believing the toggle applied.
    if (socket.isConnected?.() === false) return false;

    const channel = ChannelStore?.getChannel?.(channelId);
    const realMute = MediaEngineStore?.isMute?.() ?? false;
    const realDeaf = MediaEngineStore?.isDeaf?.() ?? false;

    // Read the camera flag from the store rather than lastPayload: after a
    // restart lastPayload is still null, and defaulting to false there would
    // silently switch off a running camera on the first toggle.
    const myId = UserStore?.getCurrentUser?.()?.id;
    const myVoiceState = myId ? VoiceStateStore?.getVoiceStateForUser?.(myId) : null;
    const selfVideo = myVoiceState?.selfVideo ?? lastPayload?.self_video ?? false;

    const payload: VoiceStatePayload = {
        guild_id: channel?.guild_id ?? null,
        channel_id: channelId,
        self_mute: realMute,
        self_deaf: realDeaf,
        self_video: selfVideo,
        flags: lastPayload?.flags ?? 0
    };

    try {
        // Goes through the patched send, which re-applies the fake flags when active.
        socket.send(OP_VOICE_STATE_UPDATE, payload);
        return true;
    } catch (err) {
        console.error("[FakeVoiceState] failed to resend voice state:", err);
        return false;
    }
}

function toggle() {
    const { fakeMute, fakeDeafen } = settings.store;

    // Both switches off means there is nothing to fake; say so instead of
    // flipping into an "on" state that does nothing.
    if (!active && !fakeMute && !fakeDeafen) {
        toast("Enable Fake Mute or Fake Deafen in the plugin settings first", Toasts.Type.FAILURE);
        return;
    }

    // The socket may not have existed at start(), or Discord may have replaced
    // it on a reconnect — make sure our hook is on the current one.
    patchSocket();

    setActive(!active);

    const inVoice = resendVoiceState();

    if (!inVoice) {
        toast(
            active
                ? "Fake voice state armed — applies when you join a voice channel"
                : "Fake voice state disarmed",
            Toasts.Type.MESSAGE
        );
        return;
    }

    const what = fakeDeafen ? "deafen" : "mute";

    toast(
        active ? `Fake ${what} enabled` : `Fake ${what} disabled`,
        active ? Toasts.Type.SUCCESS : Toasts.Type.MESSAGE
    );
}

/** Marks our wrapper so we can tell whether the hook is still installed. */
const HOOK_MARKER = "__fakeVoiceStateHook";

/** Install the outgoing-gateway hook. Safe to call repeatedly. */
function patchSocket() {
    const socket = SocketModule?.getSocket?.();
    if (!socket) {
        console.error("[FakeVoiceState] gateway socket not found");
        return false;
    }

    // Check the marker rather than object identity: Discord can swap `send` on
    // the same socket instance (and other mods may wrap it too). Trusting
    // identity alone would leave the hook silently gone while the toggle still
    // reads as on — i.e. broadcasting your real mic while you think you're faked.
    if (patchedSocket === socket && (socket.send as any)?.[HOOK_MARKER]) return true;

    originalSend = socket.send;
    patchedSocket = socket;

    const hook = function (this: any, op: number, data: any, ...args: any[]) {
        if (op === OP_VOICE_STATE_UPDATE && data) {
            lastPayload = { ...data };
            if (active) applyFakeFlags(data);
        }

        return originalSend!.apply(this, [op, data, ...args]);
    };

    Object.defineProperty(hook, HOOK_MARKER, { value: true });
    socket.send = hook;

    return true;
}

function unpatchSocket() {
    // Only restore if our hook is still the outermost wrapper; otherwise we
    // would clobber whatever replaced it.
    if (patchedSocket && originalSend && (patchedSocket.send as any)?.[HOOK_MARKER]) {
        patchedSocket.send = originalSend;
    }

    patchedSocket = null;
    originalSend = null;
}

/** Match a KeyboardEvent against the user's configured shortcut string. */
function matchesKeybind(event: KeyboardEvent) {
    const parts = settings.store.keybind
        .split("+")
        .map(part => part.trim().toLowerCase())
        .filter(Boolean);

    if (!parts.length) return false;

    const wantCtrl = parts.includes("ctrl") || parts.includes("control");
    const wantShift = parts.includes("shift");
    const wantAlt = parts.includes("alt") || parts.includes("option");
    // On macOS the usual modifier is Cmd, which is metaKey — accept it as a
    // synonym for Ctrl so one keybind string works on every OS. Without an
    // explicit metaKey check, Cmd+K would also fire a "Ctrl+K" binding.
    const wantMeta = parts.includes("cmd") || parts.includes("meta") || parts.includes("super");

    const MODIFIERS = ["ctrl", "control", "shift", "alt", "option", "cmd", "meta", "super"];
    const key = parts.find(part => !MODIFIERS.includes(part));

    if (!key) return false;

    if (wantMeta) {
        if (!event.metaKey) return false;
    } else if (wantCtrl) {
        // Ctrl in the config matches Ctrl on Windows/Linux and Cmd on macOS.
        if (!event.ctrlKey && !event.metaKey) return false;
    } else if (event.ctrlKey || event.metaKey) {
        return false;
    }

    if (event.shiftKey !== wantShift) return false;
    if (event.altKey !== wantAlt) return false;

    return event.code.toLowerCase() === `key${key}` || event.key.toLowerCase() === key;
}

function handleKeyDown(event: KeyboardEvent) {
    if (!settings.store.enableKeybind) return;
    if (event.repeat) return;
    if (!matchesKeybind(event)) return;

    event.preventDefault();
    toggle();
}

function Icon({ enabled }: { enabled: boolean; }) {
    // Reuse Vencord's own in-tree microphone icon instead of a hand-written path,
    // so it can never render as a broken/mismatched glyph. The strike-through is
    // drawn in CSS, which keeps the SVG itself untouched.
    return (
        <span className={enabled ? "vc-fvs-icon vc-fvs-icon-active" : "vc-fvs-icon"}>
            <Microphone width={20} height={20} aria-hidden="true" />
        </span>
    );
}

function FakeVoiceStateButton(props: { nameplate?: any; }) {
    const enabled = useActive();
    const { fakeMute, fakeDeafen } = settings.use(["fakeMute", "fakeDeafen"]);

    // If the mode is changed while the fake state is live, others would keep
    // seeing the old flags until something else triggers an update. Push the
    // new flags out as soon as the setting changes.
    useEffect(() => {
        if (active) resendVoiceState();
    }, [fakeMute, fakeDeafen]);

    return (
        <Button
            tooltipText={enabled ? "Disable Fake Voice State" : "Enable Fake Voice State"}
            icon={() => <Icon enabled={enabled} />}
            role="switch"
            // The wrapper spreads unknown props onto the DOM node, so this has
            // to be the literal attribute name rather than the camelCase prop.
            aria-checked={enabled}
            redGlow={enabled}
            plated={props?.nameplate != null}
            onClick={toggle}
        />
    );
}

export default definePlugin({
    name: "FakeVoiceState",
    description:
        "Appear muted and/or deafened to everyone else while you can still speak and hear. Toggle via the button next to mute/deafen or a keybind.",
    authors: [{ name: "Burzhui34", id: 0n }],
    tags: ["Voice", "Privacy"],
    settings,
    managedStyle,

    patches: [
        {
            find: "#{intl::USER_PROFILE_ACCOUNT_POPOUT_BUTTON_A11Y_LABEL}",
            predicate: () => settings.store.showButton,
            replacement: {
                match: /children:\[(?=.{0,25}?accountContainerRef)/,
                replace: "children:[$self.FakeVoiceStateButton(arguments[0]),"
            }
        }
    ],

    start() {
        patchSocket();
        window.addEventListener("keydown", handleKeyDown);
    },

    flux: {
        // Discord tears the gateway down and builds a fresh socket on logout /
        // account switch / cache clear. Re-hook on every (re)connect so the
        // fake state can never silently stop applying while the toggle still
        // reads as on.
        CONNECTION_OPEN: () => void patchSocket(),
        CONNECTION_RESUMED: () => void patchSocket(),

        // Joining a channel sends a fresh voice state through our hook already,
        // but re-arm the hook first in case the socket was swapped meanwhile.
        VOICE_CHANNEL_SELECT: () => void patchSocket()
    },

    stop() {
        window.removeEventListener("keydown", handleKeyDown);

        const wasActive = active;
        setActive(false);

        // Push the real state out before unhooking, so we don't leave others
        // seeing a stale fake mute/deafen icon.
        if (wasActive && settings.store.resetOnStop) resendVoiceState();

        unpatchSocket();
        lastPayload = null;
    },

    FakeVoiceStateButton: ErrorBoundary.wrap(FakeVoiceStateButton, { noop: true })
});
