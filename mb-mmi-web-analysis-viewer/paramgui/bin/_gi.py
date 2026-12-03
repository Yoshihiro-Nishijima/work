from warnings import filterwarnings

import gi

gi.require_versions({"Gdk": "3.0", "Gtk": "3.0"})

# PyGObjectがシグナルのoutパラメータに対応していないため、Warningが発生する
# https://gitlab.gnome.org/GNOME/pygobject/-/issues/12
filterwarnings(
    "ignore",
    r"g_value_get_int: assertion 'G_VALUE_HOLDS_INT \(value\)' failed",
    Warning,
)
