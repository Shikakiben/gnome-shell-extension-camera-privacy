#!/bin/sh
# Regenerate po/camera-privacy.pot from the JS sources (requires gettext).
set -e
cd "$(dirname "$0")"
xgettext \
  --from-code=UTF-8 \
  --language=JavaScript \
  --keyword=_ \
  --keyword=ngettext:1,2 \
  --add-comments=TRANSLATORS \
  --package-name=camera-privacy \
  --msgid-bugs-address=https://github.com/Shikakiben/gnome-shell-extension-camera-privacy/issues \
  -o po/camera-privacy.pot \
  extension.js prefs.js
