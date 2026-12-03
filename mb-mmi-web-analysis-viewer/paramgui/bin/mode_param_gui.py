import logging
import os
import sys
from collections.abc import Callable
from pathlib import PurePath
from typing import Any

import _gi  # noqa: F401
from gi.repository import Gdk, Gtk

from Common import has_design, use_custom_design
from handlers import debounce
from Mode.adc import ADCSetting
from Mode.CheckModeParam import CheckModeParam
from pydantic import ValidationError
from Util.Consts import Consts
from Util.GuiUtils import GuiUtils
from Util.jsonReader import jsonReader

provider = Gtk.CssProvider()
provider.load_from_path(
    os.path.join(os.path.dirname(__file__), "resource/mode_param_gui.css")
)


# jobType が "Camera" の時に表示
class DispMessageDialog(Gtk.Dialog):
    def __init__(self, parent, message):
        Gtk.Dialog.__init__(self, "", parent)
        header = Gtk.HeaderBar(title="Message", show_close_button=False)
        self.set_titlebar(header)
        self.set_default_size(600, 200)
        self.set_property("resizable", False)

        box = self.get_content_area()
        box.set_border_width(10)
        box.set_spacing(6)

        label = Gtk.Label(name="Label", label=message)

        box.pack_start(label, True, False, 0)

        button = self.add_button(Gtk.STOCK_OK, Gtk.ResponseType.OK)
        action_a = button.props.parent
        action_a.set_layout(Gtk.ButtonBoxStyle.EDGE)

        self.show_all()


class ModelListDialog(Gtk.Dialog):
    def __init__(self, parent, model_list: "ModelList"):
        self._model_list = model_list

        Gtk.Dialog.__init__(self, "Select Model", parent, 0)
        self.add_button(Gtk.STOCK_OK, Gtk.ResponseType.OK)
        button = self.add_button(Gtk.STOCK_CANCEL, Gtk.ResponseType.CANCEL)

        self.set_default_size(500, 500)
        self.set_property("resizable", False)

        self.select_item = None

        action_a = button.props.parent
        action_a.set_layout(Gtk.ButtonBoxStyle.EDGE)

        box = self.get_content_area()
        box.set_border_width(10)
        box.set_spacing(6)

        self.filter_label = Gtk.Label(name="filterLabel", label="Filter:", xalign=0)
        GuiUtils.set_CSS_ClassName(self.filter_label, "__inner-titileLabel")
        self.filter_input = Gtk.Entry()
        self.filter_input.connect("changed", self.on_filter_change)

        self.filter_button = Gtk.ToggleButton(label="Filter")
        GuiUtils.set_CSS_ClassName(self.filter_button, "__inner-button-filter")
        self.filter_button.connect("toggled", self.on_filter_toggled)
        self.filter_button.set_size_request(30, 1)

        self.hbox1 = Gtk.HBox(spacing=6)
        self.hbox1.pack_start(self.filter_label, False, True, 0)
        self.hbox1.pack_start(self.filter_input, True, True, 0)
        box.pack_start(self.hbox1, False, False, 0)

        self.store = Gtk.ListStore(str)
        self.create_model_list(self.store)
        self.tree_view = Gtk.TreeView.new_with_model(self.store)
        self.text_cell = Gtk.CellRendererText()
        self.text_cell.set_property("editable", False)
        self.column_text = Gtk.TreeViewColumn("Model", self.text_cell, text=0)
        self.tree_view.append_column(self.column_text)
        self.select = self.tree_view.get_selection()
        self.select.connect("changed", self.on_selection_changed)

        self.scroll1 = Gtk.ScrolledWindow(
            vexpand=False,
            valign=Gtk.Align.START,
            propagate_natural_height=True,
            max_content_height=410,
            min_content_height=410,
        )
        self.scroll1.add(self.tree_view)
        box.pack_start(self.scroll1, False, False, 0)

        self.select_item_label = Gtk.Label(
            name="selectItemLabel", label="Select Item:", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.select_item_label, "__inner-titileLabel")
        self.select_item_input = Gtk.Entry(editable=False)

        self.hbox2 = Gtk.HBox(spacing=6)
        self.hbox2.pack_start(self.select_item_label, False, True, 0)
        self.hbox2.pack_start(self.select_item_input, True, True, 0)

        # css適用
        context = self.get_style_context()
        context.add_provider_for_screen(
            self.get_screen(), provider, Gtk.STYLE_PROVIDER_PRIORITY_USER
        )

        self.show_all()

    def on_selection_changed(self, selection):
        (model, iter) = selection.get_selected()
        if iter is None:
            self.select_item = None
        else:
            path = model.get_path(iter)
            self.select_item = model[path[0]][0]

    def on_filter_change(self, _widget):
        self.create_model_list(self.store, self.get_like_str())

    def on_filter_toggled(self, _button):
        self.create_model_list(self.store, self.get_like_str())

    def get_like_str(self):
        return self.filter_input.get_text()

    def create_model_list(self, model, like=None):
        model.clear()

        for name in self._model_list.search(like):
            model.append((name,))


class MyApp(Gtk.Window):
    def __init__(
        self,
        common_param,
        common_default,
        mode_param,
        mode_default,
        param_file_path,
        *,
        settings: "Settings",
    ):
        self.common_param = common_param
        self.common_default = common_default
        self.init_param = mode_param
        self.init_mode_default = mode_default
        self.param_file_dir = os.path.dirname(param_file_path)
        self.settings = settings

        Gtk.Window.__init__(self)
        self.headerBar = Gtk.HeaderBar(
            title="MMI - Parameter Setting", show_close_button=False
        )
        self.set_titlebar(self.headerBar)
        self.set_border_width(10)
        self.set_size_request(600, 1150)
        self.grid = Gtk.Grid(row_spacing=5)

        # 参照情報表示エリア
        self.grid_common_area = Gtk.Grid(row_spacing=3)
        GuiUtils.set_CSS_ClassName(self.grid_common_area, "__common-area")

        # Job Type初期化
        job_type_vbox = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        self.job_type_label = Gtk.Label(name="jobTypeLabel", label="Job Type", xalign=0)
        GuiUtils.set_CSS_ClassName(self.job_type_label, "__titileLabel")

        self.job_type_list = Gtk.ListStore(str, str)
        job_types = [
            ("Matching", "Matching"),
            ("Trainable D2DB", "Trainable D2DB"),
            ("Trainable D2D", "Trainable D2D"),
            ("D2D", "D2D"),
            ("C2C", "C2C"),
            ("Camera", "Camera"),
        ]
        for item in job_types:
            self.job_type_list.append(item)

        self.job_type_combo = Gtk.ComboBox.new_with_model(self.job_type_list)
        self.job_type_combo.set_property("sensitive", False)
        GuiUtils.set_CSS_ClassName(self.job_type_combo, "__inner-combobox")
        job_type_renderer_text = Gtk.CellRendererText()
        self.job_type_combo.pack_start(job_type_renderer_text, True)
        self.job_type_combo.add_attribute(job_type_renderer_text, "text", 0)

        job_type_vbox.pack_start(self.job_type_label, False, False, 0)
        job_type_vbox.pack_start(self.job_type_combo, False, False, 0)

        self.grid_common_area.attach(job_type_vbox, 0, 0, 1, 1)

        # タブ初期化
        self.nb = Gtk.Notebook()
        self.nb.set_size_request(580, 500)

        # OK、Cancelボタン初期化
        self.ok_button = Gtk.Button(name="okButton", label="OK")
        self.ok_button.set_size_request(75, 30)
        self.ok_button.connect("clicked", self.on_ok_clicked)
        self.cancel_button = Gtk.Button(name="cancelButton", label="Cancel")
        self.cancel_button.set_size_request(75, 30)
        self.cancel_button.connect("clicked", self.on_cancel_clicked)

        self.buttonbox = Gtk.ButtonBox(orientation=Gtk.Orientation.HORIZONTAL)
        self.buttonbox.set_layout(Gtk.ButtonBoxStyle.EDGE)
        self.buttonbox.pack_start(self.ok_button, False, False, 0)
        self.buttonbox.pack_start(self.cancel_button, False, False, 0)

        # Message
        message_vbox = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        self.message_label = Gtk.Label(name="messageLabel", label="Message", xalign=0)
        GuiUtils.set_CSS_ClassName(self.message_label, "__titileLabel")
        self.msg_scrolledwindow = Gtk.ScrolledWindow()
        self.msg_scrolledwindow.set_hexpand(True)
        self.msg_scrolledwindow.set_vexpand(True)

        self.msg_textview = Gtk.TextView()
        self.msg_textview.set_property("editable", False)
        self.text_buffer = self.msg_textview.get_buffer()
        self.text_buffer.set_text("")
        self.msg_scrolledwindow.add(self.msg_textview)
        message_vbox.pack_start(self.message_label, False, False, 0)
        message_vbox.pack_start(self.msg_scrolledwindow, True, True, 0)

        self.grid.attach(self.grid_common_area, 0, 0, 25, 1)
        self.grid.attach(self.nb, 0, 1, 25, 1)
        self.grid.attach(self.buttonbox, 0, 2, 25, 1)
        self.grid.attach(message_vbox, 0, 3, 25, 1)
        self.add(self.grid)

        self.common_area_init(self.common_param)
        self.matching_init(self)
        self.inspection_init(self)
        self.adc_init()
        self.correction_init(self)

        # css適用
        context = self.get_style_context()
        context.add_provider_for_screen(
            self.get_screen(), provider, Gtk.STYLE_PROVIDER_PRIORITY_USER
        )

    def create_model_list(self) -> "ModelList":
        return ModelList(
            self.settings.d2db_model_path()
            if self.common_param.jobType.endswith("D2DB")
            else self.settings.d2d_model_path()
        )

    def create_adc_model_list(self) -> "ModelList":
        return ModelList(self.settings.adc_model_path())

    def common_area_init(self, common_param):
        self.design_layer_label = Gtk.Label(
            name="designLayerLabel", label="Design Layer", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.design_layer_label, "__titileLabel")

        self.design_layer_store = Gtk.ListStore(str, str, str, str, int)
        self.design_layer_treeview = Gtk.TreeView.new_with_model(
            self.design_layer_store
        )
        self.design_layer_store2 = Gtk.ListStore(int, int, int, int)
        self.design_layer_treeview2 = Gtk.TreeView.new_with_model(
            self.design_layer_store2
        )

        self.design_layer_treeview.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )
        self.design_layer_treeview2.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )

        self.column_text_layer_id = self.create_cell_text(
            "\nLayer ID", 0, width=100, ypad=3
        )
        self.column_combo_type = self.create_column_cell_combo("\nType", 1, width=90)
        self.column_combo_tone = self.create_column_cell_combo("\nTone", 2, width=60)
        self.column_combo_process = self.create_column_cell_combo(
            "\nProcess", 3, width=70
        )
        self.column_text_layer_no = self.create_cell_text(
            "\nLayer No", 0, width=100, ypad=3
        )
        self.column_text_data_type = self.create_cell_text("Data Type", 1, width=100)

        # Filter Dilation用のレンダラー作成（編集不可）
        renderer_text_filter_dilation_x = Gtk.CellRendererText()
        renderer_text_filter_dilation_y = Gtk.CellRendererText()

        def create_two_row_header(
            label_top: str, label_left: str, label_right: str
        ) -> Gtk.Widget:
            header_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
            header_label = Gtk.Label(label=label_top)
            sub_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL)
            sub_box.pack_start(Gtk.Label(label=label_left), True, True, 0)
            sub_box.pack_start(Gtk.Label(label=label_right), True, True, 0)
            header_box.pack_start(header_label, True, True, 0)
            header_box.pack_start(sub_box, True, True, 0)
            header_box.show_all()
            return header_box

        column_filter_dilation = Gtk.TreeViewColumn()
        column_filter_dilation.set_widget(
            create_two_row_header("Filter Dilation", "X", "Y")
        )
        column_filter_dilation.pack_start(renderer_text_filter_dilation_x, True)
        column_filter_dilation.add_attribute(renderer_text_filter_dilation_x, "text", 2)
        column_filter_dilation.pack_start(renderer_text_filter_dilation_y, True)
        column_filter_dilation.add_attribute(renderer_text_filter_dilation_y, "text", 3)
        column_filter_dilation.set_min_width(100)

        self.design_layer_treeview.append_column(self.column_text_layer_id)
        self.design_layer_treeview.append_column(self.column_combo_type)
        self.design_layer_treeview.append_column(self.column_combo_tone)
        self.design_layer_treeview.append_column(self.column_combo_process)
        self.design_layer_treeview2.append_column(self.column_text_layer_no)
        self.design_layer_treeview2.append_column(self.column_text_data_type)
        self.design_layer_treeview2.append_column(column_filter_dilation)

        # Layer関連List用のScrollコンテナー作成
        design_layer_scroll1 = self.create_scroll(
            self.design_layer_treeview,
            max_content_height=140,
            min_content_height=140,
        )
        design_layer_scroll2 = self.create_scroll(
            self.design_layer_treeview2,
            max_content_height=140,
            min_content_height=140,
        )

        # Scrollを同期するために、垂直Adjustmentを取得し、イベントを割り付ける
        self.scroll1_adjust = design_layer_scroll1.get_vadjustment()
        self.scroll1_adjust.connect("value-changed", self.on_scroll_layer_id__)
        self.scroll2_adjust = design_layer_scroll2.get_vadjustment()
        self.scroll2_adjust.connect("value-changed", self.on_scroll_layer_no__)

        self.manual_layout_setting_label = Gtk.Label(
            name="manualLayoutSettingLabel", label="Manual Layout Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.manual_layout_setting_label, "__titileLabel")

        self.manual_layout_setting_store = Gtk.ListStore(
            str, str, str, str, str, str, str, str
        )
        self.manual_layout_setting_treeview = Gtk.TreeView(
            model=self.manual_layout_setting_store
        )
        self.manual_layout_setting_treeview.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )

        self.column_combo_category = self.create_column_cell_combo("Category", 0)
        self.column_combo_tone = self.create_column_cell_combo("Tone", 1)
        self.column_text_size_x = self.create_cell_text("SizeX [nm]", 2)
        self.column_text_size_y = self.create_cell_text("SizeY [nm]", 3)
        self.column_text_pitch_x = self.create_cell_text("PitchX [nm]", 4)
        self.column_text_pitch_y = self.create_cell_text("PitchY [nm]", 5)
        self.column_text_shift_x = self.create_cell_text("ShiftX [nm]", 6)
        self.column_text_shift_y = self.create_cell_text("ShiftY [nm]", 7)

        self.manual_layout_setting_treeview.append_column(self.column_combo_category)
        self.manual_layout_setting_treeview.append_column(self.column_combo_tone)
        self.manual_layout_setting_treeview.append_column(self.column_text_size_x)
        self.manual_layout_setting_treeview.append_column(self.column_text_size_y)
        self.manual_layout_setting_treeview.append_column(self.column_text_pitch_x)
        self.manual_layout_setting_treeview.append_column(self.column_text_pitch_y)
        self.manual_layout_setting_treeview.append_column(self.column_text_shift_x)
        self.manual_layout_setting_treeview.append_column(self.column_text_shift_y)

        # Layer関連List用のScrollコンテナー作成
        manual_layout_scroll = self.create_scroll(
            self.manual_layout_setting_treeview,
            max_content_height=140,
            min_content_height=140,
        )

        self.hbox_layer_setting = Gtk.HBox(spacing=1)

        if not has_design(common_param.jobType, common_param.design.enabled):
            return

        match common_param.design.designType:
            case "Imported":
                self.hbox_layer_setting.pack_start(design_layer_scroll1, True, True, 0)
                self.hbox_layer_setting.pack_start(design_layer_scroll2, True, True, 0)

                self.grid_common_area.attach(self.design_layer_label, 0, 1, 5, 1)
                self.grid_common_area.attach(self.hbox_layer_setting, 0, 2, 5, 1)

            case "Custom":
                self.hbox_layer_setting.pack_start(manual_layout_scroll, True, True, 0)

                self.grid_common_area.attach(
                    self.manual_layout_setting_label, 0, 1, 5, 1
                )
                self.grid_common_area.attach(self.hbox_layer_setting, 0, 2, 5, 1)

    def on_scroll_layer_id__(self, adjustment):
        self.scroll2_adjust.set_value(adjustment.get_value())

    def on_scroll_layer_no__(self, adjustment):
        self.scroll1_adjust.set_value(adjustment.get_value())

    # ScrolledWindow 作成
    def create_scroll(self, widget, **prop):
        scroll = Gtk.ScrolledWindow(
            vexpand=False,
            valign=Gtk.Align.START,
            propagate_natural_height=True,
            propagate_natural_width=True,
        )
        for key, val in prop.items():
            scroll.set_property(key, val)
        scroll.add(widget)
        scroll.add_events(Gdk.EventMask.SCROLL_MASK)
        return scroll

    # CellRendererCombo と Column 作成
    def create_column_cell_combo(self, name, index, method=None, **prop):
        combo = self.create_cell_combo(method, **prop)
        widget = Gtk.TreeViewColumn(name, combo, text=index)
        return widget

    # CellRendererCombo 作成
    def create_cell_combo(self, method=None, **prop):
        combo = Gtk.CellRendererCombo()
        if method is not None:
            combo.connect("edited", method)
        for key, val in prop.items():
            combo.set_property(key, val)
        return combo

    # CellRendererText 作成
    def create_cell_text(self, name, index, **prop):
        text = Gtk.CellRendererText()
        for key, val in prop.items():
            text.set_property(key, val)
        widget = Gtk.TreeViewColumn(name, text, text=index)
        return widget

    # Label 作成
    def create_label(self, name, css=None, **prop):
        label = Gtk.Label(label=name)
        if css is not None:
            GuiUtils.set_CSS_ClassName(label, css)
        for key, val in prop.items():
            label.set_property(key, val)
        return label

    # ComboBox 作成
    def create_combo(self, css=None, method=None, **prop):
        combo = Gtk.ComboBox()
        if css is not None:
            GuiUtils.set_CSS_ClassName(combo, css)
        if method is not None:
            combo.connect("changed", method)
        for key, val in prop.items():
            combo.set_property(key, val)

        text = Gtk.CellRendererText()
        combo.pack_start(text, True)
        combo.add_attribute(text, "text", 0)
        return combo

    # TextBox 作成
    def create_text(self, decimal, nagative, class_name, method_name, css=None):
        widget = Gtk.Entry()
        if css is not None:
            GuiUtils.set_CSS_ClassName(widget, css)

        GuiUtils.add_validprop(
            widget, 0, 0, decimal, nagative, GuiUtils.check_input_value
        )
        setattr(widget, "validClass___", class_name)
        setattr(widget, "validMethod___", method_name)
        return widget

    def matching_init(self, _widget):
        param = self.common_param
        self.page_match = Gtk.Grid()

        # Design Matching Setting初期化
        self.design_matching_setting_label = Gtk.Label(
            name="designMatchingSettingLabel", label="Design Matching Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.design_matching_setting_label, "__titileLabel")

        self.layer_type_list = Gtk.ListStore(str, int)
        types = (
            [("Target", 0)]
            if use_custom_design(param.jobType, param.design)
            else [("All", -1), ("Target", 0), ("Lower", 1)]
        )
        for item in types:
            self.layer_type_list.append(item)

        self.matching_method_list = Gtk.ListStore(str, int)
        methods = [
            (MatchingMethod.UNIQUE_PLANE, 65539),
            (MatchingMethod.GRAD_DL, 1114117),
            (MatchingMethod.IMITATION, 1310725),
            (MatchingMethod.HIGH_DENSITY_IMITATION, 1310726),
            (MatchingMethod.HIGH_SPEED_IMITATION, 1376261),
        ]
        for item in methods:
            self.matching_method_list.append(item)

        self.matching_area_list = Gtk.ListStore(str, str)
        areas = [
            ("Original Pixel", "Original"),
            ("2048 Pixel", "2048"),
            ("1024 Pixel", "1024"),
            ("512 Pixel", "512"),
        ]
        for item in areas:
            self.matching_area_list.append(item)

        self.erosion_mitigation_list = Gtk.ListStore(str, str)
        mitigations = [
            ("Off", "0"),
            ("1 pixel Erosion", "1"),
            ("2 pixel Erosion", "2"),
            ("3 pixel Erosion", "3"),
            ("1 pixel Dilation", "4"),
            ("2 pixel Dilation", "5"),
            ("3 pixel Dilation", "6"),
        ]
        for item in mitigations:
            self.erosion_mitigation_list.append(item)

        self.alignment_mode_list = Gtk.ListStore(str, str)
        modes = [
            ("Auto", "0"),
            ("Edge-based", "1"),
            ("Contrast-based", "2"),
        ]
        for item in modes:
            self.alignment_mode_list.append(item)

        self.reduction_ratio_list = Gtk.ListStore(str, str)
        ratios = [
            ("1/1", "0"),
            ("1/2", "1"),
        ]
        for item in ratios:
            self.reduction_ratio_list.append(item)

        css = "__v-param-label"
        self.layer_type_label = self.create_label("Layer Type:", css, xalign=0)
        self.search_area_label = self.create_label("Search Area:", css, xalign=0)
        self.matching_area_label = self.create_label("Matching Area:", css, xalign=0)
        self.matching_method_label = self.create_label(
            "Matching Method:", css, xalign=0
        )
        self.erosion_mitigation_label = self.create_label(
            "Erosion Mitigation:", css, xalign=0
        )
        self.alignment_mode_label = self.create_label("Alignment Mode:", css, xalign=0)
        self.reduction_ratio_label = self.create_label(
            "Reduction Ratio:", css, xalign=0
        )

        css = "__v-param-item"
        self.layer_type_combo = self.create_combo(css=css, model=self.layer_type_list)
        self.search_area_input = self.create_text(
            0, False, CheckModeParam, "check_search_area", css
        )
        self.matching_area_combo = self.create_combo(
            css=css, model=self.matching_area_list
        )
        self.matching_method_combo = self.create_combo(
            css=css,
            method=self.on_matching_method_changed,
            model=self.matching_method_list,
        )
        self.erosion_mitigation_combo = self.create_combo(
            css=css, model=self.erosion_mitigation_list
        )
        self.alignment_mode_combo = self.create_combo(
            css=css, model=self.alignment_mode_list
        )
        self.reduction_ratio_combo = self.create_combo(
            css=css, model=self.reduction_ratio_list
        )

        self.hbox_layer_type = Gtk.HBox()
        self.hbox_search_area = Gtk.HBox()
        self.hbox_matching_area = Gtk.HBox()
        self.hbox_matching_method = Gtk.HBox()
        self.hbox_erosion_mitigation = Gtk.HBox()
        self.hbox_alignment_mode = Gtk.HBox()
        self.hbox_reduction_ratio = Gtk.HBox()

        self.hbox_layer_type.pack_start(self.layer_type_label, False, True, 0)
        self.hbox_layer_type.pack_start(self.layer_type_combo, True, True, 0)
        self.hbox_search_area.pack_start(self.search_area_label, False, True, 0)
        self.hbox_search_area.pack_start(self.search_area_input, True, True, 0)
        self.hbox_matching_area.pack_start(self.matching_area_label, False, True, 0)
        self.hbox_matching_area.pack_start(self.matching_area_combo, True, True, 0)
        self.hbox_matching_method.pack_start(self.matching_method_label, False, True, 0)
        self.hbox_matching_method.pack_start(self.matching_method_combo, True, True, 0)
        self.hbox_erosion_mitigation.pack_start(
            self.erosion_mitigation_label, False, True, 0
        )
        self.hbox_erosion_mitigation.pack_start(
            self.erosion_mitigation_combo, True, True, 0
        )
        self.hbox_alignment_mode.pack_start(self.alignment_mode_label, False, True, 0)
        self.hbox_alignment_mode.pack_start(self.alignment_mode_combo, True, True, 0)
        self.hbox_reduction_ratio.pack_start(self.reduction_ratio_label, False, True, 0)
        self.hbox_reduction_ratio.pack_start(self.reduction_ratio_combo, True, True, 0)

        self.vbox_design_matching_setting = Gtk.VBox(spacing=6)
        GuiUtils.set_CSS_ClassName(
            self.vbox_design_matching_setting, "__inner-hbox____"
        )

        self.vbox_design_matching_setting.pack_start(
            self.hbox_layer_type, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_search_area, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_matching_area, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_matching_method, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_erosion_mitigation, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_alignment_mode, True, True, 0
        )
        self.vbox_design_matching_setting.pack_start(
            self.hbox_reduction_ratio, True, True, 0
        )

        self.page_match.attach(self.design_matching_setting_label, 0, 0, 25, 1)
        self.page_match.attach(self.vbox_design_matching_setting, 0, 1, 2, 1)

        self.matching_box = Gtk.Box(name="box")
        self.matching_box.add(self.page_match)
        context = self.matching_box.get_style_context()
        context.add_provider(provider, Gtk.STYLE_PROVIDER_PRIORITY_USER)

    def inspection_init(self, _widget):
        self.page5 = Gtk.Grid(row_spacing=5)

        # Preprocessing初期化
        self.preprocessing_label = Gtk.Label(label="Preprocessing", xalign=0)
        GuiUtils.set_CSS_ClassName(self.preprocessing_label, "__titileLabel")
        self.preprocessing = Preprocessing()

        # Detection Setting初期化
        self.detection_setting_label = Gtk.Label(
            name="detectionSettingLabel", label="Detection Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.detection_setting_label, "__titileLabel")
        self.detection = DetectionSetting(
            self.common_param["jobType"],
            lambda: self.model_list_dialog_opener(self.create_model_list()),
        )

        # Defect Feature Extraction Setting初期化
        defect_feature_extraction_setting_label = Gtk.Label(
            label="Defect Feature Extraction Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(
            defect_feature_extraction_setting_label, "__titileLabel"
        )
        self.defect_feature_extraction = DefectFeatureExtractionSetting()

        # Defect Group Setting初期化
        self.defect_group_setting_label = Gtk.Label(
            name="defectGroupSettingLabel", label="Defect Group Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.defect_group_setting_label, "__titileLabel")

        self.defect_group_setting_frm = Gtk.Frame(
            margin=5,
            label_xalign=0.05,
            vexpand=False,
            valign=Gtk.Align.START,
            hexpand=False,
            halign=Gtk.Align.START,
        )
        self.defect_group_setting_chk = Gtk.CheckButton(label="Grouping")
        self.defect_group_setting_frm.set_label_widget(self.defect_group_setting_chk)

        self.distance_label = Gtk.Label(
            name="distanceLabel", label="Distance[nm]:", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.distance_label, "__param-item-label")
        self.distance_input = Gtk.Entry()
        GuiUtils.add_validprop(
            self.distance_input, 0, 100000, 1, False, GuiUtils.check_input_value
        )
        setattr(self.distance_input, "validMethod___", "check_distance")
        setattr(self.distance_input, "validClass___", CheckModeParam)

        self.hbox_defect_group_setting = Gtk.HBox()
        self.hbox_defect_group_setting.pack_start(self.distance_label, False, True, 0)
        self.hbox_defect_group_setting.pack_start(self.distance_input, False, True, 0)
        self.vbox_defect_group_setting = Gtk.VBox(spacing=6)
        GuiUtils.set_CSS_ClassName(self.vbox_defect_group_setting, "__inner-hbox____")
        GuiUtils.set_CSS_ClassName(
            self.vbox_defect_group_setting, "__inner-hbox-meas-fine-img"
        )
        self.vbox_defect_group_setting.pack_start(
            self.hbox_defect_group_setting, True, True, 0
        )
        self.defect_group_setting_frm.add(self.vbox_defect_group_setting)

        # Clipping Setting初期化
        self.clipping_setting_label = Gtk.Label(
            name="clippingSettingLabel", label="Clipping Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.clipping_setting_label, "__titileLabel")

        # Clipping Image初期化
        self.clipping_fov_label = Gtk.Label(
            name="clipImgLabel", label="FOV[um]:", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.clipping_fov_label, "__param-item-label")
        self.clipping_fov_input = Gtk.Entry()
        GuiUtils.add_validprop(
            self.clipping_fov_input, 0.135, 45, 3, False, GuiUtils.check_input_value
        )
        setattr(self.clipping_fov_input, "validMethod___", "check_clipping_fov")
        setattr(self.clipping_fov_input, "validClass___", CheckModeParam)

        clipping_fov_hbox = Gtk.HBox()
        clipping_fov_hbox.pack_start(self.clipping_fov_label, True, True, 0)
        clipping_fov_hbox.pack_start(self.clipping_fov_input, True, True, 0)

        self.clipping_setting_hbox = Gtk.VBox(spacing=6)
        GuiUtils.set_CSS_ClassName(self.clipping_setting_hbox, "__inner-hbox____")
        self.clipping_setting_hbox.pack_start(clipping_fov_hbox, True, True, 0)

        inspection_vbox1 = GuiUtils.create_box(Gtk.Orientation.VERTICAL)

        if self.common_param["jobType"] in ("D2D", "C2C"):
            inspection_vbox1.pack_start(self.preprocessing_label, False, True, 0)
            inspection_vbox1.pack_start(self.preprocessing.widget, False, True, 0)

        inspection_vbox1.pack_start(self.detection_setting_label, False, True, 0)
        inspection_vbox1.pack_start(self.detection.widget, False, True, 0)
        inspection_vbox1.pack_start(
            defect_feature_extraction_setting_label, False, True, 0
        )
        inspection_vbox1.pack_start(
            self.defect_feature_extraction.widget, False, True, 0
        )
        inspection_vbox1.pack_start(self.defect_group_setting_label, False, True, 0)
        inspection_vbox1.pack_start(self.defect_group_setting_frm, False, True, 0)
        inspection_vbox1.pack_start(self.clipping_setting_label, False, True, 0)
        inspection_vbox1.pack_start(self.clipping_setting_hbox, False, True, 0)

        # Defect Filter Setting初期化
        defect_filter_setting_label = GuiUtils.create_label(
            "Defect Filter Setting", "__titileLabel"
        )
        self.defect_filter_setting = DefectFilterSetting()

        inspection_vbox2 = GuiUtils.create_box(
            Gtk.Orientation.VERTICAL, "__saparate-box"
        )
        inspection_vbox2.pack_start(defect_filter_setting_label, False, True, 0)
        inspection_vbox2.pack_start(self.defect_filter_setting.widget, False, True, 0)

        segmentation_label = GuiUtils.create_label(
            "Segmentation Setting", "__titileLabel"
        )
        self.segmentation_setting = SegmentationSetting(
            margin_start=5, settings=self.settings
        )
        segmentation_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=5)
        segmentation_box.add(segmentation_label)
        segmentation_box.add(self.segmentation_setting.widget)

        if self.common_param["jobType"] == "Trainable D2D":
            self.detection.model_entry.connect(
                "changed",
                debounce(
                    lambda editable: self.segmentation_setting.set_model_name(
                        editable.get_text()
                    ),
                    500,
                ),
            )

        self.page5.attach(inspection_vbox1, 0, 0, 1, 1)
        self.page5.attach(inspection_vbox2, 1, 0, 1, 1)
        self.page5.attach(segmentation_box, 0, 1, 2, 1)

        self.inspection_box = Gtk.Box(name="box")
        self.inspection_box.add(self.page5)
        context = self.inspection_box.get_style_context()
        context.add_provider(provider, Gtk.STYLE_PROVIDER_PRIORITY_USER)

    def adc_init(self):
        self.adc = ADCSetting(
            lambda: self.model_list_dialog_opener(self.create_adc_model_list())
        )
        self.adc_box = Gtk.Box(
            orientation=Gtk.Orientation.VERTICAL, spacing=5, margin_top=5
        )
        self.adc_box.add(self.adc.model.widget)
        self.adc_box.add(GuiUtils.create_label("Upload Classes", "__titileLabel"))
        self.adc_box.add(self.adc.upload_classes.widget)

    def correction_init(self, _widget):
        # Correction初期化
        css = "__v-param-label"
        self.correction_mag_x_label = GuiUtils.create_label(
            "Correction Mag X:", css, xalign=0
        )
        self.correction_mag_y_label = self.create_label(
            "Correction Mag Y:", css, xalign=0
        )
        self.correction_rotation_label = self.create_label(
            "Correction Rotation:", css, xalign=0
        )

        css = "__v-param-item"
        self.correction_mag_x_input = self.create_text(
            10, False, CheckModeParam, "check_correction_mag_x", css
        )
        self.correction_mag_y_input = self.create_text(
            10, False, CheckModeParam, "check_correction_mag_y", css
        )
        self.correction_rotation_input = self.create_text(
            3, True, CheckModeParam, "check_correction_rotation"
        )

        self.hbox_correction_mag_x = Gtk.HBox()
        self.hbox_correction_mag_y = Gtk.HBox()
        self.hbox_correction_rotation = Gtk.HBox()

        self.hbox_correction_mag_x.pack_start(
            self.correction_mag_x_label, False, True, 0
        )
        self.hbox_correction_mag_x.pack_start(
            self.correction_mag_x_input, False, True, 0
        )
        self.hbox_correction_mag_y.pack_start(
            self.correction_mag_y_label, False, True, 0
        )
        self.hbox_correction_mag_y.pack_start(
            self.correction_mag_y_input, False, True, 0
        )
        self.hbox_correction_rotation.pack_start(
            self.correction_rotation_label, False, True, 0
        )
        self.hbox_correction_rotation.pack_start(
            self.correction_rotation_input, False, True, 0
        )

        self.vbox_correction = Gtk.VBox(spacing=6)
        GuiUtils.set_CSS_ClassName(self.vbox_correction, "__inner-hbox____")

        self.vbox_correction.pack_start(self.hbox_correction_mag_x, True, True, 0)
        self.vbox_correction.pack_start(self.hbox_correction_mag_y, True, True, 0)
        self.vbox_correction.pack_start(self.hbox_correction_rotation, True, True, 0)

        self.digital_abcc = DigitalABCC()

        if self.common_param["jobType"] in ("Matching", "D2D", "C2C"):
            self.vbox_correction.pack_start(self.digital_abcc.widget, True, True, 0)

        self.page_correction = Gtk.Grid()
        self.page_correction.attach(self.vbox_correction, 0, 0, 1, 1)

        self.correction_box = Gtk.Box(name="box")
        self.correction_box.add(self.page_correction)
        context = self.correction_box.get_style_context()
        context.add_provider(provider, Gtk.STYLE_PROVIDER_PRIORITY_USER)

    def on_job_type_combo_selchanged(self, _widget):
        tree_iter = self.job_type_combo.get_active_iter()
        if tree_iter is not None:
            model = self.job_type_combo.get_model()
            item = model[tree_iter][1]

            self.nb.append_page(self.correction_box, Gtk.Label(label="Correction"))

            # Notebookにタブを追加
            if has_design(item, self.common_param.design.enabled):
                self.nb.append_page(self.matching_box, Gtk.Label(label="Matching"))

                if self.common_param.design.designType == "Custom":
                    self.defect_filter_setting.hide_layer()
            else:
                self.correction_mag_x_input.set_sensitive(False)
                self.correction_mag_y_input.set_sensitive(False)
                self.defect_filter_setting.hide_layer()

            if item != "Trainable D2D":
                # Segmentation Settingを非表示にする
                self.page5.remove_row(1)

            if item != "Matching":
                self.nb.append_page(self.inspection_box, Gtk.Label(label="Inspection"))
                self.nb.append_page(self.adc_box, Gtk.Label(label="ADC"))

            self.show_all()

    def on_matching_method_changed(self, widget):
        flag = GuiUtils.get_combo_value(widget, 0).endswith(MatchingMethod.IMITATION)

        self.erosion_mitigation_combo.set_sensitive(flag)
        self.alignment_mode_combo.set_sensitive(flag)
        self.reduction_ratio_combo.set_sensitive(flag)

    def model_list_dialog_opener(
        self, model_list: "ModelList"
    ) -> Callable[[Callable[[str], Any]], None]:
        def open_dialog(on_select: Callable[[str], Any]) -> None:
            dialog_ = ModelListDialog(self, model_list)

            try:
                response = dialog_.run()

                if response == Gtk.ResponseType.OK:
                    if name := dialog_.select_item:
                        on_select(name)
            finally:
                dialog_.destroy()

        return open_dialog

    def on_ok_clicked(self, _widget):
        try:
            model_lists = ModelListsContext(
                d2db=ModelList(self.settings.d2db_model_path()),
                d2d=ModelList(self.settings.d2d_model_path()),
                adc=self.create_adc_model_list(),
            )
            validated = ModeRecipe.model_validate(
                self.get_parameter(),
                context={
                    "common": CommonRecipe(job_type=self.common_param["jobType"]),
                    "model_lists": model_lists,
                },
            ).model_dump_json(indent=2, by_alias=True)
        except ValidationError as exc_:
            self.text_buffer.set_text(
                "".join(
                    line
                    for line in str(exc_).splitlines(True)
                    if "For further information visit https://errors.pydantic.dev/"
                    not in line
                )
            )
            return

        file_path = os.path.join(self.param_file_dir, Consts.MODE_PARAM_FILE_NAME)

        try:
            with open(file_path, "w") as f:
                f.write(validated)
        except Exception:
            logging.exception(f"Failed to save file: {file_path}")
            raise
        else:
            logging.info(f"Successfully saved file: {file_path}")

        self.close()

    def on_cancel_clicked(self, _widget):
        sys.exit(1)

    """
     画面の情報を指定されたパラメータに設定する
    """

    def get_parameter(self):
        return {
            "matching": self.get_matching_parameter(),
            "inspection": self.get_inspection_parameter(),
            "adc": self.get_adc_parameter(),
            "correction": self.get_correction_param(),
        }

    def get_matching_parameter(self):
        return {
            "layerType": GuiUtils.get_combo_value(self.layer_type_combo, 0),
            "searchArea": int(self.search_area_input.get_text()),
            "matchingArea": GuiUtils.get_combo_value(self.matching_area_combo, 1),
            "matchingMethod": GuiUtils.get_combo_value(self.matching_method_combo, 0),
            "erosionMitigation": GuiUtils.get_combo_value(
                self.erosion_mitigation_combo, 0
            ),
            "alignmentMode": GuiUtils.get_combo_value(self.alignment_mode_combo, 0),
            "reductionRatio": GuiUtils.get_combo_value(self.reduction_ratio_combo, 0),
        }

    def get_inspection_parameter(self):
        return {
            "preprocessing": self.preprocessing.value,
            "detection": self.detection.value,
            "defectFeatureExtraction": self.defect_feature_extraction.value,
            "defectGroup": {
                "grouping": self.defect_group_setting_chk.get_active(),
                "distance": float(self.distance_input.get_text()),
            },
            "clipping": {
                "fov": float(self.clipping_fov_input.get_text()),
            },
            "defectFilters": self.defect_filter_setting.value,
            "segSensitivity": self.segmentation_setting.value,
        }

    def get_adc_parameter(self):
        return self.adc.value

    def get_correction_param(self):
        return {
            "correctionMagX": float(self.correction_mag_x_input.get_text()),
            "correctionMagY": float(self.correction_mag_y_input.get_text()),
            "correctionRotation": float(self.correction_rotation_input.get_text()),
            "digitalABCC": self.digital_abcc.value,
        }

    """
     指定されたパラメータを画面に設定する
    """

    def set_disp_parameter(self, common_param, mode_param):
        # Common Area
        self.set_disp_common_area_parameter(common_param)

        # Measurement
        self.set_disp_matching_parameter(mode_param)

        # Inspection
        self.set_disp_inspection_parameter(mode_param)

        # ADC
        self.set_disp_adc_parameter(mode_param)

        # Correction
        self.set_disp_correction_param(mode_param)

    def set_disp_common_area_parameter(self, param):
        # Job Type
        value = param.get("jobType")
        GuiUtils.set_combo_value(self.job_type_combo, value, 1)

        self.set_disp_common_area_imported_parameter(param)
        self.set_disp_common_area_custom_parameter(param)

    def set_disp_common_area_imported_parameter(self, param):
        # mode_param の layer で使用
        self.layer_ids = []

        # Design Layer
        index = 0
        param_idd_layer = GuiUtils.getJsonParam(
            param, self.common_default, "design", "designLayer"
        )
        if not isinstance(param_idd_layer, list):
            param_idd_layer = []
        for layer_info in param_idd_layer:
            param_layers = (
                GuiUtils.getJsonParam(layer_info, Consts.DEFAULT_IDD_LAYER, "layers")
                if isinstance(layer_info, dict)
                else {}
            )
            for no, sub_info in enumerate(param_layers):
                self.design_layer_store.append(("", "", "", "", 0))
                self.design_layer_store2.append((0, 0, 0, 0))

                if no == 0:
                    value = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "layerID"
                    )
                    self.design_layer_store[index][0] = str(value)
                    self.layer_ids.append(value)

                    value = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "type"
                    )
                    self.design_layer_store[index][1] = value

                    value = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "tone"
                    )
                    self.design_layer_store[index][2] = value

                    value = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "process"
                    )
                    self.design_layer_store[index][3] = value

                value = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "layerNo"
                )
                self.design_layer_store2[index][0] = value

                value = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "dataType"
                )
                self.design_layer_store2[index][1] = value

                value = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "filterDilationX"
                )
                self.design_layer_store2[index][2] = value

                value = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "filterDilationY"
                )
                self.design_layer_store2[index][3] = value

                index = index + 1

    def set_disp_common_area_custom_parameter(self, param):
        # Manual Layout Setting
        param_manual = GuiUtils.getJsonParam(
            param, self.common_default, "design", "manualLayout"
        )
        default_manual = self.common_default.design.manualLayout

        self.manual_layout_setting_store.append(("", "", "", "", "", "", "", ""))

        value = GuiUtils.getJsonParam(param_manual, default_manual, "category")
        self.manual_layout_setting_store[0][0] = value

        value = GuiUtils.getJsonParam(param_manual, default_manual, "tone")
        self.manual_layout_setting_store[0][1] = value

        value = GuiUtils.getJsonParam(param_manual, default_manual, "sizeX")
        self.manual_layout_setting_store[0][2] = GuiUtils.format_float_str(value, 3)

        value = GuiUtils.getJsonParam(param_manual, default_manual, "sizeY")
        self.manual_layout_setting_store[0][3] = GuiUtils.format_float_str(value, 3)

        value = GuiUtils.getJsonParam(param_manual, default_manual, "pitchX")
        self.manual_layout_setting_store[0][4] = GuiUtils.format_float_str(value, 3)

        value = GuiUtils.getJsonParam(param_manual, default_manual, "pitchY")
        self.manual_layout_setting_store[0][5] = GuiUtils.format_float_str(value, 3)

        value = GuiUtils.getJsonParam(param_manual, default_manual, "shiftX")
        self.manual_layout_setting_store[0][6] = GuiUtils.format_float_str(value, 3)

        value = GuiUtils.getJsonParam(param_manual, default_manual, "shiftY")
        self.manual_layout_setting_store[0][7] = GuiUtils.format_float_str(value, 3)

    def set_disp_matching_parameter(self, param):
        set_param = GuiUtils.getJsonParam(param, self.init_mode_default, "matching")
        set_default = self.init_mode_default.matching

        # Measurement - Design Matching Setting
        design = self.common_param.design.designType
        value = GuiUtils.getJsonParam(set_param, set_default, "layerType")
        default = set_default.layerType if design == "Imported" else "Target"
        value = GuiUtils.get_model_value(self.layer_type_list, value, 0, 0, default)
        GuiUtils.set_combo_value(self.layer_type_combo, value, 0)

        value = GuiUtils.getJsonParam(set_param, set_default, "searchArea")
        default = set_default.searchArea
        self.search_area_input.set_text(
            GuiUtils.get_disp_setting_param_int(
                value, CheckModeParam, "check_search_area", default
            )
        )

        value = GuiUtils.getJsonParam(set_param, set_default, "matchingArea")
        default = set_default.matchingArea
        value = GuiUtils.get_model_value(self.matching_area_list, value, 1, 0, default)
        GuiUtils.set_combo_value(self.matching_area_combo, value, 0)

        value = GuiUtils.getJsonParam(set_param, set_default, "matchingMethod")
        default = set_default.matchingMethod
        value = GuiUtils.get_model_value(
            self.matching_method_list, value, 0, 0, default
        )
        GuiUtils.set_combo_value(self.matching_method_combo, value, 0)

        value = GuiUtils.getJsonParam(set_param, set_default, "erosionMitigation")
        default = set_default.erosionMitigation
        value = GuiUtils.get_model_value(
            self.erosion_mitigation_list, value, 0, 0, default
        )
        GuiUtils.set_combo_value(self.erosion_mitigation_combo, value, 0)

        value = GuiUtils.getJsonParam(set_param, set_default, "alignmentMode")
        default = set_default.alignmentMode
        value = GuiUtils.get_model_value(self.alignment_mode_list, value, 0, 0, default)
        GuiUtils.set_combo_value(self.alignment_mode_combo, value, 0)

        value = GuiUtils.getJsonParam(set_param, set_default, "reductionRatio")
        default = set_default.reductionRatio
        value = GuiUtils.get_model_value(
            self.reduction_ratio_list, value, 0, 0, default
        )
        GuiUtils.set_combo_value(self.reduction_ratio_combo, value, 0)

    def set_disp_inspection_parameter(self, param):
        param_inspection = GuiUtils.getJsonParam(
            param, self.init_mode_default, "inspection"
        )
        default_inspection = self.init_mode_default.inspection

        # Inspection - Preprocessing
        preprocessing = param_inspection.get("preprocessing")
        self.preprocessing.value = {} if preprocessing is None else preprocessing

        # Inspection - Detection Setting
        detection = param_inspection.get("detection")
        self.detection.value = {} if detection is None else detection

        # Inspection - Defect Feature Extraction Setting
        defect_feature_extraction = param_inspection.get("defectFeatureExtraction")
        self.defect_feature_extraction.value = (
            {} if defect_feature_extraction is None else defect_feature_extraction
        )

        # Inspection - Defect Group Setting
        set_param = GuiUtils.getJsonParam(
            param_inspection, default_inspection, "defectGroup"
        )
        set_default = default_inspection.defectGroup

        value = GuiUtils.getJsonParam(set_param, set_default, "grouping")
        if not isinstance(value, bool):
            value = False
        self.defect_group_setting_chk.set_active(value)

        value = GuiUtils.getJsonParam(set_param, set_default, "distance")
        default = set_default.distance
        self.distance_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckModeParam, "check_distance", default, 1
            )
        )

        # Inspection - Clipping Setting
        set_param = GuiUtils.getJsonParam(
            param_inspection, default_inspection, "clipping"
        )
        set_default = default_inspection.clipping

        value = GuiUtils.getJsonParam(set_param, set_default, "fov")
        default = set_default.clippingFov
        self.clipping_fov_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckModeParam, "check_clipping_fov", default, 3
            )
        )

        # Inspection - Defect Filter Setting
        defect_filters = param_inspection.get("defectFilters")
        self.defect_filter_setting.set_imported_design_layer_ids(self.layer_ids)
        self.defect_filter_setting.value = (
            [] if defect_filters is None else defect_filters
        )

        # Inspection - Segmentation Setting
        sensitivities = param_inspection.get("segSensitivity")
        self.segmentation_setting.value = [] if sensitivities is None else sensitivities

    def set_disp_adc_parameter(self, param):
        adc = param.get("adc")
        self.adc.value = {} if adc is None else adc

    def set_disp_correction_param(self, param):
        # Correction
        temp_param = GuiUtils.getJsonParam(param, self.init_mode_default, "correction")
        temp_default = self.init_mode_default.correction

        value = GuiUtils.getJsonParam(temp_param, temp_default, "correctionMagX")
        default = temp_default.correctionMagX
        self.correction_mag_x_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckModeParam, "check_correction_mag_x", default, 10
            )
        )

        value = GuiUtils.getJsonParam(temp_param, temp_default, "correctionMagY")
        default = temp_default.correctionMagY
        self.correction_mag_y_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckModeParam, "check_correction_mag_y", default, 10
            )
        )

        value = GuiUtils.getJsonParam(temp_param, temp_default, "correctionRotation")
        default = temp_default.correctionRotation
        self.correction_rotation_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckModeParam, "check_correction_rotation", default, 3
            )
        )

        digital_abcc = temp_param.get("digitalABCC")
        self.digital_abcc.value = {} if digital_abcc is None else digital_abcc


if __name__ == "__main__":
    if os.environ.get("SSH_CONNECTION"):
        from logging.handlers import RotatingFileHandler

        logging.basicConfig(
            level=logging.INFO,
            format=(
                "%(levelname).1s, [%(asctime)-15s #%(process)s] "
                "%(levelname)5s -- mode: %(message)s"
            ),
            handlers=[
                RotatingFileHandler(
                    "/home/hitachi/mb/log/mmi_param_gui.log",
                    maxBytes=1048576,
                    backupCount=1,
                )
            ],
        )
        hostdir = "/mnt/HOST"
    else:
        hostdir = ""

    if len(sys.argv) != 3:
        logging.error(f"\nArgument Error. [argc={len(sys.argv)}]")
        sys.exit(127)

    sys.path.insert(1, os.fspath(PurePath(__file__).parents[2] / "backend"))

    from mbmmi.env import Settings
    from mbmmi.model import ModelList, ModelListsContext
    from mbmmi.recipe import Common as CommonRecipe
    from mbmmi.recipe import Mode as ModeRecipe
    from mbmmi.recipe.adc import ensure_adc_compatibility
    from mbmmi.recipe.matching import MatchingMethod
    from Mode.defect_feature_extraction import DefectFeatureExtractionSetting
    from Mode.defect_filter import DefectFilterSetting
    from Mode.detection import DetectionSetting
    from Mode.digital_abcc import DigitalABCC
    from Mode.preprocessing import Preprocessing
    from Mode.segmentation import SegmentationSetting

    relative_path = os.path.join(os.path.dirname(__file__), Consts.DEFAULT_DIR_PATH)
    common_path = os.path.join(hostdir, sys.argv[1], Consts.COMMON_PARAM_FILE_NAME)
    mode_path = os.path.join(hostdir, sys.argv[2], Consts.MODE_PARAM_FILE_NAME)

    try:
        common = jsonReader()
        common_json = common.loadJsonToDict(common_path)
        logging.info(f"Successfully loaded file: {common_path}")

        if os.path.exists(mode_path):
            mode_json = common.loadJsonToDict(mode_path)
            logging.info(f"Successfully loaded file: {mode_path}")
        else:
            logging.error("\nParameter File NotFound!! Use default")
            mode_json = common.loadJsonFromData(
                ModeRecipe().model_dump_json(by_alias=True)
            )
    except Exception:
        logging.exception("load mode")
        sys.exit(3)

    if common_json is None:
        logging.error(f"\nFile NotFound!! File Path={common_path}")

    settings = Settings()
    win = MyApp(
        common_json,
        common_default_json := common.loadJsonFromData(
            CommonRecipe().model_dump_json(by_alias=True)
        ),
        mode_json,
        mode_default_json := common.loadJsonFromData(
            ModeRecipe().model_dump_json(by_alias=True)
        ),
        mode_path,
        settings=settings,
    )
    if common_json.jobType == "Camera":
        # ダイアログを表示して修了
        win.set_visible(False)
        message = '"Camera mode" has been set as JobType on Common Parameters.'
        # 親を引数に渡さないとTerminalに警告が表示される
        dialog = DispMessageDialog(win, message)
        dialog.run()
        dialog.destroy()
        sys.exit(1)

    # 整合性チェック
    message = []
    job_type = common_json.get("jobType")

    if (
        use_custom_design(
            job_type, GuiUtils.getJsonParam(common_json, common_default_json, "design")
        )
        and GuiUtils.getJsonParam(
            mode_json,
            mode_default_json,
            "matching",
            "layerType",
        )
        != "Target"
    ):
        message.append(
            'Caution! Layer Type was automatically set to "Target" because Custom was set as DesignType in Common Setting'
        )

    ensure_adc_compatibility(mode_json)

    try:
        model_lists = ModelListsContext(
            d2db=ModelList(settings.d2db_model_path()),
            d2d=ModelList(settings.d2d_model_path()),
            adc=ModelList(settings.adc_model_path()),
        )
        ModeRecipe.model_validate(
            mode_json,
            context={
                "common": CommonRecipe(job_type=common_json["jobType"]),
                "model_lists": model_lists,
            },
        )
    except ValidationError as exc:
        message.extend(
            line
            for line in str(exc).splitlines()
            if "For further information visit https://errors.pydantic.dev/" not in line
        )

    win.text_buffer.set_text("\n".join(message))

    # jobType の不正は修了
    if GuiUtils.get_model_value(win.job_type_list, job_type, 1) is None:
        sys.exit(3)

    win.set_disp_parameter(common_json, mode_json)
    win.on_job_type_combo_selchanged(None)
    win.set_resizable(False)
    win.connect("destroy", Gtk.main_quit)
    win.show_all()

    try:
        win.segmentation_setting.set_size(
            len(mode_json["inspection"]["segSensitivity"])
        )
    except (KeyError, TypeError):
        win.segmentation_setting.set_size(0)

    Gtk.main()
