/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export const settings = definePluginSettings({
    fakeMute: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "While active, report yourself as muted (you can still talk)"
    },
    fakeDeafen: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "While active, report yourself as deafened (you can still hear)"
    },
    showButton: {
        type: OptionType.BOOLEAN,
        default: true,
        restartNeeded: true,
        description: "Show a toggle button next to the mute/deafen buttons"
    },
    enableKeybind: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Enable a keyboard shortcut to toggle fake voice state"
    },
    keybind: {
        type: OptionType.STRING,
        default: "Ctrl+Shift+K",
        // Deliberately NOT Ctrl+Shift+M / Ctrl+Shift+D: those are Discord's own
        // Toggle Mute / Toggle Deafen hotkeys, handled natively before the page
        // ever sees the event, so preventDefault cannot stop them. Binding to
        // one would toggle this plugin AND flip your real mic in one press.
        description: "Shortcut for the toggle. Avoid Ctrl+Shift+M and Ctrl+Shift+D — Discord already uses those"
    },
    showToasts: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Show a toast whenever the fake voice state is toggled"
    },
    resetOnStop: {
        type: OptionType.BOOLEAN,
        default: true,
        description: "Restore your real voice state when the plugin is disabled"
    }
});

export default settings;
