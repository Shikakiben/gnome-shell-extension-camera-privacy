// SPDX-License-Identifier: GPL-3.0-or-later
"use strict";

import Gio from "gi://Gio";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";
import {
  ExtensionPreferences,
  gettext as _,
} from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export default class CameraPrivacyPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    const settings = this.getSettings();

    const page = new Adw.PreferencesPage({
      icon_name: "camera-web-symbolic",
    });
    window.add(page);

    // Keyboard shortcut
    const shortcuts = new Adw.PreferencesGroup({
      title: _("Keyboard shortcut"),
    });
    page.add(shortcuts);

    const accel =
      settings.get_strv("keybinding-toggle-camera")[0] ||
      "<Super><Shift>backslash";
    const keyRow = new Adw.EntryRow({
      title: _("Disable / enable the camera"),
      show_apply_button: true,
      text: accel,
    });
    const resetButton = new Gtk.Button({
      icon_name: "edit-clear-symbolic",
      tooltip_text: _("Reset"),
      valign: Gtk.Align.CENTER,
    });
    resetButton.connect("clicked", () => {
      settings.reset("keybinding-toggle-camera");
      keyRow.text =
        settings.get_strv("keybinding-toggle-camera")[0] ||
        "<Super><Shift>backslash";
    });
    keyRow.add_suffix(resetButton);
    keyRow.connect("apply", () => {
      settings.set_strv("keybinding-toggle-camera", [keyRow.text]);
    });
    shortcuts.add(keyRow);

    // Feedback
    const feedback = new Adw.PreferencesGroup({ title: _("Feedback") });
    page.add(feedback);

    const osdRow = new Adw.SwitchRow({
      title: _("OSD notification"),
      subtitle: _("Show an on-screen notification when toggling"),
    });
    settings.bind("show-osd", osdRow, "active", Gio.SettingsBindFlags.DEFAULT);
    feedback.add(osdRow);

    const soundRow = new Adw.SwitchRow({
      title: _("Feedback sounds"),
      subtitle: _("Play a sound when the camera is disabled or enabled"),
    });
    settings.bind(
      "play-feedback-sounds",
      soundRow,
      "active",
      Gio.SettingsBindFlags.DEFAULT,
    );
    feedback.add(soundRow);

    // Icon
    const appearance = new Adw.PreferencesGroup({ title: _("Top bar") });
    page.add(appearance);

    const visibleRow = new Adw.SwitchRow({
      title: _("Show icon"),
      subtitle: _("Always show the icon in the top bar"),
    });
    visibleRow.active = settings.get_string("icon-visibility") !== "never";
    visibleRow.connect("notify::active", () => {
      settings.set_string(
        "icon-visibility",
        visibleRow.active ? "always" : "never",
      );
    });
    settings.connect("changed::icon-visibility", () => {
      const active = settings.get_string("icon-visibility") !== "never";
      if (visibleRow.active !== active) visibleRow.active = active;
    });
    appearance.add(visibleRow);

    // Privacy portal mirror
    const system = new Adw.PreferencesGroup({ title: _("System") });
    page.add(system);

    const portalRow = new Adw.SwitchRow({
      title: _("Also block sandboxed apps"),
      subtitle:
        _(
          "Toggle the GNOME privacy setting (disable-camera) to deny the camera portal",
        ),
    });
    settings.bind(
      "use-portal-lockdown",
      portalRow,
      "active",
      Gio.SettingsBindFlags.DEFAULT,
    );
    system.add(portalRow);
  }
}
