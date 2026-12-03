"""

"""
import unicodedata

from gi.repository import Gdk, Gtk

from Util.Utils import Utils


class GuiUtils:
    def __init__(self):
        """construct"""

    """
    regex match
    """

    @classmethod
    def set_CSS_ClassName(cls, widget, classname):
        context = widget.get_style_context()
        context.add_class(classname)

    @classmethod
    def format_float_str(cls, value, decimalPos):
        val__ = value
        if not isinstance(value, float):
            val__ = float(value)
        return f"{val__:.0{decimalPos}f}"

    # 指定されたメソッドを引数付きで呼び出し
    @classmethod
    def func_call(cls, method, s, args=None):
        if args is None or len(args) == 0:
            return getattr(s, method)
        else:
            return getattr(s, method)(*args)

    @classmethod
    def isControlKey(cls, keyval):
        c = Gdk.keyval_to_unicode(keyval)
        return unicodedata.category(chr(c)) == "Cc"

    """
    Comboboxの選択されている値を取得する
    """

    @classmethod
    def get_combo_value(cls, combo, valueIndex=0):
        model = combo.get_model()
        if valueIndex < 0 or valueIndex >= model.get_n_columns():
            return None
        tree_iter = combo.get_active_iter()
        return model[tree_iter][valueIndex] if tree_iter is not None else None

    """
    Modelリストの中から、valueに対応するインデックスを取得する
    """

    @classmethod
    def get_model_value(cls, model, value, textIndex=0, targetIndex=0, default=None):
        index = cls.get_model_value_index(model, value, textIndex)
        if targetIndex < 0 or targetIndex >= model.get_n_columns():
            return None

        return model[index][targetIndex] if index >= 0 else default

    """
    Modelリストの中から、valueに対応するインデックスを取得する
    """

    @classmethod
    def get_model_value_index(cls, model, value, textIndex=0):
        find = False
        index = 0
        iter = model.get_iter_first()
        while iter is not None:
            if model.get_value(iter, textIndex) == value:
                find = True
                break
            index += 1
            iter = model.iter_next(iter)
        return index if find is True else -1

    """
      Combobox表示リストの中から、valueに対応するインデックスを取得する
    """

    @classmethod
    def get_combo_value_index(cls, combo, value, textIndex=0):
        return cls.get_model_value_index(combo.get_model(), value, textIndex)

    """
      Comboboxに指定した値を設定する
    """

    @classmethod
    def set_combo_value(cls, combo, value, textIndex=0, default=0):
        index = cls.get_combo_value_index(combo, value, textIndex)
        if not index >= 0:
            index = default
        combo.set_active(index)

        return index >= 0

    @classmethod
    def copy_property(cls, name, src, dest):
        if hasattr(src, name):
            setattr(dest, name, cls.func_call(name, src))

    @classmethod
    def on_numberField_keypress(cls, widget, event):
        keyval = event.keyval
        if cls.isControlKey(keyval):
            return False
        keyval = Gdk.keyval_to_unicode(keyval)
        text = widget.get_text().strip()
        if keyval == Gdk.KEY_period:
            pos = widget.DecimalLength___ if hasattr(widget, "DecimalLength___") else 0
            if pos <= 0:
                return True
            else:
                return "." in text
        elif keyval == Gdk.KEY_minus:
            allowNegative = (
                widget.AllowNegative___
                if hasattr(widget, "AllowNegative___")
                else False
            )
            if not allowNegative:
                return True
            elif "-" in text:
                return True
            else:
                return widget.props.cursor_position != 0
        else:
            return keyval < Gdk.KEY_0 or Gdk.KEY_9 < keyval

    @classmethod
    def on_numberField_foucs_in_event(cls, widget, _event):
        setattr(widget, "editBfValue___", widget.get_text())

    @classmethod
    def on_numberField_foucs_out_event(cls, widget, _event, callbackFunc):
        text = widget.get_text()
        if callbackFunc is not None and not callbackFunc(widget):
            text = widget.editBfValue___
        pos = widget.DecimalLength___ if hasattr(widget, "DecimalLength___") else 0
        widget.set_text(cls.format_float_str(text, pos))

    @classmethod
    def add_validprop(
        cls,
        widget,
        min=None,
        max=None,
        decimalPos=0,
        allowNegative=False,
        callbackfunc=None,
    ):
        setattr(widget, "DecimalLength___", decimalPos)
        setattr(widget, "AllowNegative___", allowNegative)
        if max is not None and min is not None:
            setattr(widget, "MaxValue___", max)
            setattr(widget, "MaxValue___", min)
        if isinstance(widget, Gtk.Entry):
            widget.connect("focus_in_event", cls.on_numberField_foucs_in_event)
            widget.connect(
                "focus_out_event", cls.on_numberField_foucs_out_event, callbackfunc
            )
            widget.connect("key-press-event", GuiUtils.on_numberField_keypress)

    @classmethod
    def on_cell_number_editing_start(cls, cell_renderer, editable, _path):
        if isinstance(editable, Gtk.Entry):
            cls.copy_property("DecimalLength___", cell_renderer, editable)
            cls.copy_property("AllowNegative___", cell_renderer, editable)
            editable.connect("key-press-event", cls.on_numberField_keypress)

    @classmethod
    def check_input_value(cls, widget):
        text = widget.get_text()
        valid_method = (
            widget.validMethod___ if hasattr(widget, "validMethod___") else None
        )
        valid_class = widget.validClass___ if hasattr(widget, "validClass___") else None
        if valid_method is None or valid_class is None:
            return True
        pos = widget.DecimalLength___ if hasattr(widget, "DecimalLength___") else 0
        if pos is None:
            return cls.check_int_value(text, valid_class, valid_method)
        elif pos == 0:
            return cls.check_int_value(text, valid_class, valid_method)
        else:
            return cls.check_float_value(text, valid_class, valid_method)

    @classmethod
    def check_str_value(cls, value, valid_class_nm, valid_method_nm):
        return value is not None and getattr(valid_class_nm, valid_method_nm)(
            str(value)
        )

    @classmethod
    def check_int_value(cls, value, valid_class_nm, valid_method_nm):
        return Utils.isInt(value) and getattr(valid_class_nm, valid_method_nm)(
            int(value)
        )

    @classmethod
    def check_float_value(cls, value, valid_class_nm, valid_method_nm):
        return Utils.isFloat(value) and getattr(valid_class_nm, valid_method_nm)(
            float(value)
        )

    @classmethod
    def get_disp_setting_param_str(cls, value, class_nm, method_nm, default):
        return (
            value
            if cls.check_str_value(value, class_nm, method_nm)
            and isinstance(value, str)
            else default
        )

    @classmethod
    def get_disp_setting_param_int(cls, value, class_nm, method_nm, default):
        val = str(default)
        if cls.check_int_value(value, class_nm, method_nm) and (
            isinstance(value, int) or isinstance(value, float)
        ):
            if value - int(value) == 0:
                # 小数以下の値が 0 なら取得
                val = str(int(value))
        return val

    @classmethod
    def get_disp_setting_param_float(
        cls, value, class_nm, method_nm, default, decimal_pos
    ):
        val = (
            float(value)
            if cls.check_float_value(value, class_nm, method_nm)
            and (isinstance(value, int) or isinstance(value, float))
            else float(default)
        )
        return f"{val:.0{decimal_pos}f}"

    @classmethod
    def convert_to_defect_definition_dict(cls, model):
        """save TreeModel to dict by key of "DefectDefinition"."""
        _dict = {}
        _list = []
        itr = model.get_iter_first()
        while itr is not None:
            _cdict = cls.row_to_dict(model, itr)
            _list.append(_cdict)
            itr = model.iter_next(itr)
        _dict["DefectDefinition"] = _list
        return _dict

    @classmethod
    def row_to_dict(cls, model, itr):
        _dict = {}
        row = model[itr]
        if row[2]:
            # Userclass
            _dict["name"] = row[3]
            if row[6].isdecimal():
                _dict["code"] = int(row[6])
            _dict["checked"] = row[1]
        elif row[7] != "":
            # Metrics
            _dict["metrics"] = row[7]
            try:
                _dict["less_than"] = float(row[8])
            except Exception:
                pass
            try:
                _dict["greater_than"] = float(row[9])
            except Exception:
                pass
        else:
            _dict["operator"] = row[3]

        _list = []
        citr = model.iter_children(itr)
        while citr is not None:
            cdict = cls.row_to_dict(model, citr)
            _list.append(cdict)
            citr = model.iter_next(citr)

        if len(_list) > 0:
            _dict["conditions"] = _list

        return _dict

    @classmethod
    def getValueInList(cls, model, value, textIndex=0, targetIndex=0, default=None):
        rlt = cls.get_model_value(model, value, textIndex, targetIndex)
        if rlt is None:
            rlt = cls.get_model_value(model, default, textIndex, targetIndex)
        return rlt

    # Label 作成
    @classmethod
    def create_label(cls, name, css=None, **prop):
        label = Gtk.Label(label=name, xalign=0)
        if css is not None:
            GuiUtils.set_CSS_ClassName(label, css)
        for key, val in prop.items():
            label.set_property(key, val)
        return label

    # TextBox 作成(String型)
    @classmethod
    def create_str_text(cls, css=None, method=None, **prop):
        widget = Gtk.Entry()
        if css is not None:
            cls.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)

        if method is not None:
            widget.connect("focus_in_event", GuiUtils.on_numberField_foucs_in_event)
            widget.connect("focus_out_event", method, None)
        return widget

    # TextBox 作成(Number型)
    @classmethod
    def create_num_text(
        cls, decimal, nagative, class_name, method_name, css=None, **prop
    ):
        widget = Gtk.Entry()
        if css is not None:
            GuiUtils.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)

        GuiUtils.add_validprop(
            widget, 0, 0, decimal, nagative, GuiUtils.check_input_value
        )
        setattr(widget, "validClass___", class_name)
        setattr(widget, "validMethod___", method_name)
        return widget

    # Button 作成
    @classmethod
    def create_button(cls, name, css=None, method=None, **prop):
        widget = Gtk.Button(label=name)
        if css is not None:
            cls.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)

        if method is not None:
            widget.connect("clicked", method)
        return widget

    # CheckBox 作成
    @classmethod
    def create_checkbox(cls, name, css=None, method=None, **prop):
        widget = Gtk.CheckButton(label=name)
        if css is not None:
            cls.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)

        if method is not None:
            widget.connect("clicked", method)
        return widget

    # Frame 作成
    @classmethod
    def create_frame(cls, name, css=None, **prop):
        widget = Gtk.Frame(
            label=name,
            label_xalign=0.05,
            halign=Gtk.Align.START,
            hexpand=True,
            valign=Gtk.Align.START,
            vexpand=True,
        )
        if css is not None:
            GuiUtils.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)
        return widget

    # Box 作成
    @classmethod
    def create_box(cls, direction, css=None, **prop):
        widget = Gtk.Box(orientation=direction)
        if css is not None:
            GuiUtils.set_CSS_ClassName(widget, css)
        for key, val in prop.items():
            widget.set_property(key, val)
        return widget

    @classmethod
    def getJsonParam(cls, param, default, *keys):
        if not isinstance(param, dict):
            param = default

        key = keys[0]
        p_value = param.get(key)
        d_value = default.get(key)

        # データが無い場合はデフォルトを取得する
        if p_value is None:
            p_value = d_value

        # Key の数だけ再帰して目的の値を取得する
        if len(keys) > 1:
            arg = keys[1:]
            return cls.getJsonParam(p_value, d_value, *arg)
        else:
            return p_value
