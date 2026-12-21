// SPDX-License-Identifier: GPL-3.0-or-later
"use strict";

import Gio from "gi://Gio";
import Gtk from "gi://Gtk";
import Adw from "gi://Adw";
import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export default class CameraPrivacyPreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    const settings = this.getSettings();

    const page = new Adw.PreferencesPage({
      icon_name: "camera-web-symbolic",
    });
    window.add(page);

    // Keyboard shortcut
    const shortcuts = new Adw.PreferencesGroup({ title: "Raccourci clavier" });
    page.add(shortcuts);

    const accel =
      settings.get_strv("keybinding-toggle-camera")[0] ||
      "<Super><Shift>backslash";
    const keyRow = new Adw.EntryRow({
      title: "Couper / autoriser la caméra",
      show_apply_button: true,
      text: accel,
    });
    const resetButton = new Gtk.Button({
      icon_name: "edit-clear-symbolic",
      tooltip_text: "Réinitialiser",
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
    const feedback = new Adw.PreferencesGroup({ title: "Retour" });
    page.add(feedback);

    const osdRow = new Adw.SwitchRow({
      title: "Notification OSD",
      subtitle: "Afficher une notification à l'écran lors de la bascule",
    });
    settings.bind("show-osd", osdRow, "active", Gio.SettingsBindFlags.DEFAULT);
    feedback.add(osdRow);

    const soundRow = new Adw.SwitchRow({
      title: "Sons de retour",
      subtitle: "Jouer un son quand la caméra est coupée ou autorisée",
    });
    settings.bind(
      "play-feedback-sounds",
      soundRow,
      "active",
      Gio.SettingsBindFlags.DEFAULT,
    );
    feedback.add(soundRow);

    // Icon
    const appearance = new Adw.PreferencesGroup({ title: "Barre du haut" });
    page.add(appearance);

    const visibleRow = new Adw.SwitchRow({
      title: "Afficher l'icône",
      subtitle: "Toujours afficher l'icône dans la barre du haut",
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
    const system = new Adw.PreferencesGroup({ title: "Système" });
    page.add(system);

    const portalRow = new Adw.SwitchRow({
      title: "Bloquer aussi les applications sandboxées",
      subtitle:
        "Basculer le réglage de confidentialité GNOME (disable-camera) pour refuser le portail caméra",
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
