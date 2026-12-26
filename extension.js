// SPDX-License-Identifier: GPL-3.0-or-later
"use strict";

import GLib from "gi://GLib";
import Gio from "gi://Gio";
import St from "gi://St";
import Meta from "gi://Meta";
import Shell from "gi://Shell";
import GObject from "gi://GObject";
import Clutter from "gi://Clutter";

import * as Main from "resource:///org/gnome/shell/ui/main.js";
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";
import { Extension, gettext as _ } from "resource:///org/gnome/shell/extensions/extension.js";

const HELPER_PATH = "/usr/local/libexec/camera-privacy-helper";
const KEYBINDING_KEY = "keybinding-toggle-camera";
const POLL_INTERVAL_MS = 5000;

const ICON_ON = "camera-web-symbolic";
const ICON_OFF = "camera-disabled-symbolic";

function iconNameForState(state) {
  return state === "off" ? ICON_OFF : ICON_ON;
}

function showOsd(text, state) {
  Main.osdWindowManager.showAll(
    Gio.Icon.new_for_string(iconNameForState(state)),
    text,
  );
}

class AudioPlayer {
  #on;
  #off;

  constructor(dir) {
    this.#on = dir.get_child("sounds/on.ogg");
    this.#off = dir.get_child("sounds/off.ogg");
  }

  #play(file) {
    global.display
      .get_sound_player()
      .play_from_file(file, "Camera toggle", null);
  }

  playOn() {
    this.#play(this.#on);
  }

  playOff() {
    this.#play(this.#off);
  }
}

const CameraPanelButton = GObject.registerClass(
  { GTypeName: "CameraPrivacyPanelButton" },
  class extends PanelMenu.Button {
    _init(extension) {
      super._init(0.0, "Camera Privacy indicator", false);
      this.icon = new St.Icon({
        icon_name: ICON_ON,
        style_class: "system-status-icon",
      });
      this.add_child(this.icon);
      this._clickGesture.connectObject(
        "recognize",
        (gesture) => {
          if (gesture.get_button() === Clutter.BUTTON_SECONDARY)
            extension.openPreferences();
          else
            extension.toggleCamera();
        },
        this,
      );
    }
  },
);

export default class CameraPrivacyExtension extends Extension {
  enable() {
    this._settings = this.getSettings();
    this._privacySettings = new Gio.Settings({
      schema_id: "org.gnome.desktop.privacy",
    });
    this._audioPlayer = new AudioPlayer(this.dir);
    this._busy = false;
    this._state = "unknown";
    this._pollId = null;
    this._lastAlertTime = 0;

    this._cameraMonitor = new Shell.CameraMonitor();
    this._cameraMonitor.connectObject(
      "notify::cameras-in-use",
      () => this._onCamerasInUseChanged(),
      this,
    );

    this._panelButton = new CameraPanelButton(this);
    Main.panel.addToStatusArea(
      "Camera Privacy indicator",
      this._panelButton,
      0,
      "right",
    );
    this._panelButton.visible = this._iconShouldBeVisible();

    this._settings.connectObject(
      "changed::icon-visibility",
      () => this._updateVisibility(),
      "changed::keybinding-toggle-camera",
      () => {
        this._removeKeybinding();
        this._addKeybinding();
      },
      this,
    );
    this._addKeybinding();
    this._syncOnStartup();
    this._onCamerasInUseChanged();

    this._pollId = GLib.timeout_add(
      GLib.PRIORITY_DEFAULT,
      POLL_INTERVAL_MS,
      () => {
        this._poll();
        return GLib.SOURCE_CONTINUE;
      },
    );
  }

  disable() {
    if (this._pollId) {
      GLib.Source.remove(this._pollId);
      this._pollId = null;
    }
    this._removeKeybinding();
    this._settings.disconnectObject(this);
    this._cameraMonitor?.disconnectObject(this);
    this._cameraMonitor = null;
    this._panelButton?.destroy();
    this._panelButton = null;
    this._audioPlayer = null;
    this._settings = null;
    this._privacySettings = null;
  }

  _iconShouldBeVisible() {
    return this._settings.get_string("icon-visibility") !== "never";
  }

  _updateVisibility() {
    if (this._panelButton)
      this._panelButton.visible = this._iconShouldBeVisible();
  }

  _addKeybinding() {
    const actionMode = Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW;
    Main.wm.addKeybinding(
      KEYBINDING_KEY,
      this._settings,
      Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
      actionMode,
      () => {
        this.toggleCamera();
      },
    );
  }

  _removeKeybinding() {
    Main.wm.removeKeybinding(KEYBINDING_KEY);
  }

  _refresh(status = this._getStatus()) {
    this._state = status.state || "unknown";
    if (!this._panelButton) return;
    this._panelButton.icon.icon_name = iconNameForState(this._state);
    this._updateVisibility();
  }

  _syncOnStartup() {
    const status = this._getStatus();
    this._refresh(status);

    if (status.state === "nohelper" || status.state === "unknown")
      return;

    if (status.state === "off" || status.state === "partial") {
      // Camera already cut (e.g. extension reloaded while cut): persist state
      // and mirror the portal lockdown setting.
      this._settings.set_boolean("camera-disabled", true);
      this._setPortalLockdown(status.state === "off");
      return;
    }

    // If the persisted setting says disabled but hardware is back on (reboot,
    // USB replug), re-apply the cut.
    if (this._settings.get_boolean("camera-disabled")) {
      this._busy = true;
      this._runHelper("off")
        .then(() => {
          const s = this._getStatus();
          this._refresh(s);
          this._setPortalLockdown(s.state === "off");
        })
        .catch((e) => logError(e))
        .finally(() => {
          this._busy = false;
        });
    }
  }

  _poll() {
    if (this._busy) return;
    const status = this._getStatus();
    // Always keep the icon in sync with the hardware state, including when the
    // camera was changed outside the extension.
    this._refresh(status);

    // Only re-cut while the camera is supposed to stay disabled (USB replug,
    // external reactivation, ...); otherwise the state is user-controlled.
    if (!this._settings.get_boolean("camera-disabled")) return;

    // Camera was disabled by us, but hardware is back on (USB replug or someone
    // ran the helper directly): warn and cut again.
    if (status.state === "on") {
      this._alertText(_("Camera reactivated!"), "on");
      this._busy = true;
      this._runHelper("off")
        .then(() => {
          const s = this._getStatus();
          this._refresh(s);
          this._setPortalLockdown(s.state === "off");
        })
        .catch((e) => logError(e))
        .finally(() => {
          this._busy = false;
        });
    }
  }

  _onCamerasInUseChanged() {
    if (!this._cameraMonitor?.cameras_in_use) return;
    // Only alert when the camera is supposed to be cut; during an intentional
    // use the user knows the camera is enabled.
    if (!this._settings.get_boolean("camera-disabled")) return;
    this._alertText(_("Camera in use!"), "on");
  }

  _alertText(text, state = "on") {
    // Avoid double alerts (e.g. poll + CameraMonitor in the same second).
    const now = GLib.get_monotonic_time();
    if (now - this._lastAlertTime < 3 * 1000 * 1000) return;
    this._lastAlertTime = now;
    if (this._settings.get_boolean("play-feedback-sounds"))
      this._audioPlayer.playOn();
    if (this._settings.get_boolean("show-osd")) showOsd(text, state);
  }

  async toggleCamera() {
    if (this._busy) return;
    const status = this._getStatus();

    if (status.state === "nohelper") {
      this._showOsd(_("Camera helper not installed"), "on");
      return;
    }
    if (status.state === "unknown") {
      this._showOsd(_("Unknown camera state"), "on");
      return;
    }
    if (status.state === "none") {
      this._showOsd(_("No camera detected"), "on");
      return;
    }

    const cut = status.state !== "off";
    this._busy = true;
    try {
      await this._runHelper(cut ? "off" : "on");
      const s = this._getStatus();
      this._refresh(s);
      if (cut) {
        if (s.state === "off") {
          this._settings.set_boolean("camera-disabled", true);
          this._setPortalLockdown(true);
          this._feedback(true);
        } else {
          this._settings.set_boolean("camera-disabled", false);
          this._showOsd(_("Partial camera cut"), "on");
        }
      } else {
        if (s.state === "on") {
          this._settings.set_boolean("camera-disabled", false);
          this._setPortalLockdown(false);
          this._feedback(false);
        } else {
          this._showOsd(_("Incomplete camera restore"), "off");
        }
      }
    } catch (e) {
      logError(e);
      this._showOsd(_("Camera toggle failed"), cut ? "on" : "off");
    } finally {
      this._busy = false;
    }
  }

  _feedback(cut) {
    if (this._settings.get_boolean("play-feedback-sounds")) {
      if (cut)
        this._audioPlayer.playOff();
      else
        this._audioPlayer.playOn();
    }
    if (this._settings.get_boolean("show-osd"))
      showOsd(cut ? _("Camera disabled") : _("Camera enabled"), cut ? "off" : "on");
  }

  _showOsd(text, state) {
    if (this._settings.get_boolean("show-osd")) showOsd(text, state);
  }

  _setPortalLockdown(disabled) {
    if (!this._settings.get_boolean("use-portal-lockdown")) return;
    try {
      if (this._privacySettings.get_boolean("disable-camera") !== disabled)
        this._privacySettings.set_boolean("disable-camera", disabled);
    } catch (e) {
      logError(e);
    }
  }

  _getStatus() {
    if (!GLib.file_test(HELPER_PATH, GLib.FileTest.IS_EXECUTABLE))
      return { state: "nohelper", active: "0", blocked: "0" };
    try {
      const proc = Gio.Subprocess.new(
        [HELPER_PATH, "status"],
        Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE,
      );
      const [, out] = proc.communicate_utf8(null, null);
      const res = {};
      for (const line of (out || "").trim().split("\n")) {
        const i = line.indexOf("=");
        if (i > 0) res[line.slice(0, i)] = line.slice(i + 1).trim();
      }
      if (!res.state) res.state = "unknown";
      return res;
    } catch (e) {
      logError(e);
      return { state: "unknown" };
    }
  }

  _runHelper(verb) {
    return new Promise((resolve, reject) => {
      let proc;
      try {
        proc = Gio.Subprocess.new(
          ["pkexec", HELPER_PATH, verb],
          Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE,
        );
      } catch (e) {
        reject(e);
        return;
      }
      proc.wait_check_async(null, (p, res) => {
        try {
          p.wait_check_finish(res);
          resolve();
        } catch (e) {
          reject(e);
        }
      });
    });
  }
}
