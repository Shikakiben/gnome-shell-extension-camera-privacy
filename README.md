# Camera Privacy — GNOME Shell extension

**English** | [Français](#francais)

<a id="english"></a>
## English

GNOME Shell 51 (Wayland) extension to **completely cut the camera** from the
top bar, with an icon, keyboard shortcut, OSD and feedback sounds — like
"Nothing to say" does for the microphone.

![Camera Privacy preferences](screenshot.png)

*Preferences window (English UI; French on a French system).*

### How it works

- **USB cameras**: a small root helper writes `0` (cut) / `1` (restore) to
  `/sys/bus/usb/devices/<port>/authorized`. The device disappears completely
  (`/dev/video*`, PipeWire nodes), for every application.
- **Non-USB cameras** (platform/PCI integrated cameras): falls back to
  `unbind` / `bind` of the driver via `/sys/bus/.../drivers/<driver>/`.
- Cameras are detected generically from `/sys/class/video4linux/video*/device`
  (no hardcoded port, vendor or model).
- Also mirrors `org.gnome.desktop.privacy disable-camera` so sandboxed apps
  using the Camera portal are refused (optional, in preferences).

### Features

- Top bar icon: `camera-web-symbolic` (camera active) /
  `camera-disabled-symbolic` (camera cut).
- Left click: cut / restore. Right click: preferences.
- Configurable keyboard shortcut (default `<Super><Shift>backslash`).
- OSD "Caméra coupée" / "Caméra autorisée".
- Feedback sounds (`sounds/off.ogg`, `sounds/on.ogg`).
- Persistent state: if the camera was cut, the cut is re-applied when the
  extension starts and when the USB camera re-appears (replug).

### Requirements

- GNOME Shell 51 on Wayland.
- One-time root install of the helper (a polkit rule then allows members of
  `wheel`, `sudo` or `admin` in an active local session to toggle the camera
  **without password**).
- `pkexec` (polkit), `bash`, standard sysfs.

### Installation

#### Option 1 — release zip

Download the zip from the latest
[release](https://github.com/Shikakiben/gnome-shell-extension-camera-privacy/releases),
then:

```bash
gnome-extensions install --force camera-privacy@shikakiben.github.io.shell-extension.zip
# log out and back in, then:
gnome-extensions enable camera-privacy@shikakiben.github.io
# install the root helper once (asks for the admin password once):
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh
```

#### Option 2 — git clone

```bash
git clone https://github.com/Shikakiben/gnome-shell-extension-camera-privacy.git /tmp/camera-privacy
cd /tmp/camera-privacy
gnome-extensions pack --force \
  --schema=schemas/org.gnome.shell.extensions.camera-privacy.gschema.xml \
  --extra-source=sounds --extra-source=camera-privacy-helper \
  --extra-source=install-helper.sh \
  --extra-source=org.gnome.shell.extensions.camera-privacy.policy \
  --extra-source=50-camera-privacy.rules \
  --podir=po --gettext-domain=camera-privacy \
  -o /tmp .
gnome-extensions install --force /tmp/camera-privacy@shikakiben.github.io.shell-extension.zip
# log out and back in, then:
gnome-extensions enable camera-privacy@shikakiben.github.io
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh
```

Check: `/usr/local/libexec/camera-privacy-helper status` should print
`state=on` (or `off`).

### Preferences

- Keyboard shortcut (with reset button).
- OSD notification.
- Feedback sounds.
- Show the top bar icon (always / never).
- Also block sandboxed apps (`disable-camera`).

### Uninstall

```bash
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh --uninstall
gnome-extensions disable camera-privacy@shikakiben.github.io
rm -rf ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io
```

`--uninstall` restores the cameras and removes the helper, the polkit action
and the polkit rule.

### Security note

- Without the helper installed, the extension shows "Camera helper not
  installed" and cannot cut the camera.
- `disable-camera` alone does not block unsandboxed applications; the helper
  really cuts the hardware.
- The passwordless polkit rule applies to any process running as a user of
  group `wheel`, `sudo` or `admin` in an active local session (leave the
  rule file out if you prefer a password prompt on each toggle).

### Translations

UI strings are in English in the source and translated with gettext. French
is included (`po/fr.po`); on a French system the UI is shown in French.
To add a language, copy `po/camera-privacy.pot` to `po/<lang>.po`, translate
it, and rebuild the zip/release (the workflow compiles every `po/*.po` to
`locale/<lang>/LC_MESSAGES/camera-privacy.mo`). Use `./update-po.sh` to
regenerate the `.pot` after changing source strings.

### Credits

Inspired by
[Nothing to say](https://github.com/wbolster/nothing-to-say) (microphone
toggle, top bar icon, OSD and sounds).

### License

GPL-3.0 — see [LICENSE](LICENSE).

---

<a id="francais"></a>
## Français

[English](#english)

Extension GNOME Shell 51 (Wayland) pour **couper complètement la caméra**
depuis la barre du haut, avec icône, raccourci clavier, OSD et sons de
retour — comme « Nothing to say » pour le microphone.

![Préférences de Camera Privacy](screenshot.png)

*Fenêtre de préférences (interface en anglais ; en français sur un système
français).*

### Fonctionnement

- **Caméras USB** : un petit helper root écrit `0` (coupé) / `1` (rétabli)
  dans `/sys/bus/usb/devices/<port>/authorized`. Le périphérique disparaît
  complètement (`/dev/video*`, nœuds PipeWire), pour toutes les applications.
- **Caméras non-USB** (intégrées plateforme/PCI) : `unbind` / `bind` du
  pilote via `/sys/bus/.../drivers/<driver>/`.
- Détection générique des caméras via `/sys/class/video4linux/video*/device`
  (aucun port, vendor ou modèle codé en dur).
- Bascule aussi `org.gnome.desktop.privacy disable-camera` pour que les
  applications sandboxées passant par le portail Camera soient refusées
  (optionnel, dans les préférences).

### Fonctionnalités

- Icône barre du haut : `camera-web-symbolic` (caméra active) /
  `camera-disabled-symbolic` (caméra coupée).
- Clic gauche : couper / rétablir. Clic droit : préférences.
- Raccourci clavier configurable (défaut `<Super><Shift>backslash`).
- OSD « Caméra coupée » / « Caméra autorisée ».
- Sons de retour (`sounds/off.ogg`, `sounds/on.ogg`).
- État persistant : si la caméra était coupée, la coupure est réappliquée au
  démarrage de l'extension et si la caméra USB réapparaît.

### Besoins

- GNOME Shell 51 sur Wayland.
- Installation unique du helper en root (une règle polkit autorise ensuite
  les membres de `wheel`, `sudo` ou `admin` en session locale active à
  basculer la caméra **sans mot de passe**).
- `pkexec` (polkit), `bash`, sysfs standard.

### Installation

#### Option 1 — zip de la release

Télécharger le zip depuis la dernière
[release](https://github.com/Shikakiben/gnome-shell-extension-camera-privacy/releases),
puis :

```bash
gnome-extensions install --force camera-privacy@shikakiben.github.io.shell-extension.zip
# se reconnecter, puis :
gnome-extensions enable camera-privacy@shikakiben.github.io
# installer le helper root une fois (mot de passe admin demandé une fois) :
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh
```

#### Option 2 — git clone

```bash
git clone https://github.com/Shikakiben/gnome-shell-extension-camera-privacy.git /tmp/camera-privacy
cd /tmp/camera-privacy
gnome-extensions pack --force \
  --schema=schemas/org.gnome.shell.extensions.camera-privacy.gschema.xml \
  --extra-source=sounds --extra-source=camera-privacy-helper \
  --extra-source=install-helper.sh \
  --extra-source=org.gnome.shell.extensions.camera-privacy.policy \
  --extra-source=50-camera-privacy.rules \
  --podir=po --gettext-domain=camera-privacy \
  -o /tmp .
gnome-extensions install --force /tmp/camera-privacy@shikakiben.github.io.shell-extension.zip
# se reconnecter, puis :
gnome-extensions enable camera-privacy@shikakiben.github.io
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh
```

Vérifier : `/usr/local/libexec/camera-privacy-helper status` doit afficher
`state=on` (ou `off`).

### Préférences

- Raccourci clavier (avec bouton Réinitialiser).
- Notification OSD.
- Sons de retour.
- Afficher l'icône dans la barre du haut (toujours / jamais).
- Bloquer aussi les applications sandboxées (`disable-camera`).

### Désinstallation

```bash
sudo bash ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io/install-helper.sh --uninstall
gnome-extensions disable camera-privacy@shikakiben.github.io
rm -rf ~/.local/share/gnome-shell/extensions/camera-privacy@shikakiben.github.io
```

`--uninstall` rétablit les caméras et retire le helper, l'action polkit et la
règle polkit.

### Note de sécurité

- Sans le helper, l'extension affiche « Helper caméra non installé » et ne
  peut pas couper la caméra.
- `disable-camera` seul ne bloque pas les applications non sandboxées ; c'est
  le helper qui coupe réellement le matériel.
- La règle polkit sans mot de passe s'applique à tout processus lancé sous un
  utilisateur des groupes `wheel`, `sudo` ou `admin` en session locale active
  (retirer le fichier de règle si vous préférez un mot de passe à chaque
  bascule).

### Traductions

Les chaînes de l'interface sont en anglais dans les sources et traduites via
gettext. Le français est fourni (`po/fr.po`) ; sur un système en français,
l'interface s'affiche en français. Pour ajouter une langue, copiez
`po/camera-privacy.pot` en `po/<langue>.po`, traduisez-le, puis reconstruisez
le zip/la release (le workflow compile chaque `po/*.po` vers
`locale/<langue>/LC_MESSAGES/camera-privacy.mo`). `./update-po.sh` régénère
le `.pot` après modification des chaînes source.

### Crédits

Inspiré de [Nothing to say](https://github.com/wbolster/nothing-to-say)
(bascule micro, icône barre du haut, OSD et sons).

### Licence

GPL-3.0 — voir [LICENSE](LICENSE).
