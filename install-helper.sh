#!/bin/bash
# Installe (ou désinstalle) le helper root de l'extension Camera Privacy.
# Usage :
#   sudo ./install-helper.sh              # installe helper + policy + règle polkit
#   sudo ./install-helper.sh --uninstall  # réautorise les caméras et retire tout
set -eu

HELPER_DST=/usr/local/libexec/camera-privacy-helper
POLICY_DST=/usr/share/polkit-1/actions/org.gnome.shell.extensions.camera-privacy.policy
RULE_DST=/etc/polkit-1/rules.d/50-camera-privacy.rules
STATE_DIR=/run/camera-privacy

need_root() {
    if [ "$(id -u)" -ne 0 ]; then
        echo "Cette commande doit être lancée en root (sudo ou pkexec)." >&2
        exit 1
    fi
}

reload_polkit() {
    systemctl try-restart polkit 2>/dev/null || true
}

if [ "${1:-}" = "--uninstall" ]; then
    need_root
    if [ -x "$HELPER_DST" ]; then
        "$HELPER_DST" on >/dev/null 2>&1 || true
    fi
    rm -f "$HELPER_DST" "$POLICY_DST" "$RULE_DST"
    rm -rf "$STATE_DIR"
    reload_polkit
    echo "Helper Camera Privacy désinstallé et caméras réactivées."
    exit 0
fi

need_root
SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)

install -d -m 0755 /usr/local/libexec
install -m 0755 -o root -g root "$SCRIPT_DIR/camera-privacy-helper" "$HELPER_DST"
install -m 0644 -o root -g root \
    "$SCRIPT_DIR/org.gnome.shell.extensions.camera-privacy.policy" "$POLICY_DST"
install -d -m 0755 /etc/polkit-1/rules.d
install -m 0644 -o root -g root "$SCRIPT_DIR/50-camera-privacy.rules" "$RULE_DST"
reload_polkit

echo "Helper Camera Privacy installé :"
echo "  $HELPER_DST"
echo "  $POLICY_DST"
echo "  $RULE_DST"
