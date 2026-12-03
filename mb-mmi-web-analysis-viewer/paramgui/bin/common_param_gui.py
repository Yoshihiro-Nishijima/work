import logging
import os
import sqlite3
import sys
from pathlib import PurePath
from typing import Any, ClassVar

import _gi  # noqa: F401
from Common import has_design
from Common.CheckDesign import CheckDesign
from gi.repository import Gdk, Gtk
from handlers import (
    IntEntryRange,
    on_number_entry_focus_out,
    on_positive_int_entry_insert_text,
)
from pydantic import ValidationError
from Util.Consts import Consts
from Util.GuiUtils import GuiUtils
from Util.jsonReader import jsonReader

provider = Gtk.CssProvider()
provider.load_from_path(
    os.path.join(os.path.dirname(__file__), "resource/design_param_gui.css")
)


class DialogExample(Gtk.Dialog):
    def __init__(self, parent):
        env_path = os.getenv("MMI_RUN_DIR", "/run/mmi")
        self.db_path = os.path.join(env_path, "design.db")

        Gtk.Dialog.__init__(self, "Select Design Data", parent, 0)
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
        self.create_design_list(self.store)
        self.tree_view = Gtk.TreeView.new_with_model(self.store)
        self.text_cell = Gtk.CellRendererText()
        self.text_cell.set_property("editable", False)
        self.column_text = Gtk.TreeViewColumn("Design Name", self.text_cell, text=0)
        self.tree_view.append_column(self.column_text)
        self.select = self.tree_view.get_selection()
        self.select.connect("changed", self.on_design_selection_changed)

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

    def on_design_selection_changed(self, selection):
        (model, iter) = selection.get_selected()
        if iter is None:
            self.select_item = None
        else:
            path = model.get_path(iter)
            self.select_item = model[path[0]][0]

    def on_filter_change(self, _widget):
        self.create_design_list(self.store, self.get_like_str())

    def on_filter_toggled(self, _button):
        self.create_design_list(self.store, self.get_like_str())

    def get_like_str(self):
        return self.filter_input.get_text()

    def create_design_list(self, model, like=None):
        conn = None
        try:
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            model.clear()
            if like is not None:
                escaped__ = like.replace("%", "\\%")
                escaped__ = escaped__.replace("_", "\\_")
                c.execute(
                    "select name from DesignInfo WHERE name like ? AND status like 'import%' ESCAPE '\\' ORDER BY name;",
                    (f"{escaped__}%",),
                )
            else:
                c.execute(
                    "select name from DesignInfo WHERE status like 'import%' ORDER BY name;"
                )
            list_ = c.fetchall()
            for item in list_:
                model.append(item)
        except Exception:
            logging.exception("fetch design list")
        finally:
            if conn is not None:
                conn.close()


class _MaximumNumberOfDefects:
    _range: ClassVar[IntEntryRange]

    def __init__(self, job_type: Gtk.ComboBox):
        if not hasattr(self.__class__, "_range"):
            self.__class__._range = IntEntryRange.from_pydantic_field_info(
                CommonRecipe.model_fields["num_defects"]
            )

        max_length = self._range.max_length
        self._entry = Gtk.Entry(max_length=max_length, width_chars=max_length, xalign=1)
        self._entry.connect("insert-text", on_positive_int_entry_insert_text)
        self._entry.connect("focus-out-event", on_number_entry_focus_out, self._range)

        self._box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, margin=5, spacing=5)
        self._box.add(Gtk.Label(label="Maximum Number of Defects"))
        self._box.add(self._entry)
        self._box.add(Gtk.Label(label=self._range.label))

        job_type.connect("changed", self._on_job_type_changed)
        self._box.connect("show", lambda _: self._on_job_type_changed(job_type))

    @property
    def widget(self) -> Gtk.Widget:
        return self._box

    @property
    def value(self) -> str:
        return self._range.clamp(self._entry.get_text())

    @value.setter
    def value(self, num_defects: Any) -> None:
        self._entry.handler_block_by_func(on_positive_int_entry_insert_text)

        try:
            self._entry.set_text(
                str(
                    int(
                        CommonRecipe.model_fields["num_defects"].default
                        if num_defects is None
                        else num_defects
                    )
                )
            )
        except (TypeError, ValueError):
            self._entry.set_text(str(num_defects))
        finally:
            self._entry.handler_unblock_by_func(on_positive_int_entry_insert_text)

    def _on_job_type_changed(self, combo: Gtk.ComboBox):
        if iter_ := combo.get_active_iter():
            self._box.set_visible(
                combo.get_model()[iter_][0] not in ("Matching", "Camera")
            )


class MyApp(Gtk.Window):
    def __init__(self, param, default, param_file_path):
        self.init_param = param
        self.init_default = default
        self.param_file_dir = os.path.dirname(param_file_path)
        Gtk.Window.__init__(self)
        self.headerBar = Gtk.HeaderBar(
            title="MMI - Common Setting", show_close_button=False
        )
        self.set_titlebar(self.headerBar)
        self.set_border_width(10)
        self.set_size_request(670, 700)
        self.grid = Gtk.Grid(row_spacing=5)
        self.grid_design = Gtk.Grid(row_spacing=5)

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
        self.job_type_combo.connect("changed", self.on_job_type_combo_selchanged)
        GuiUtils.set_CSS_ClassName(self.job_type_combo, "__inner-combobox")
        job_type_renderer_text = Gtk.CellRendererText()
        self.job_type_combo.pack_start(job_type_renderer_text, True)
        self.job_type_combo.add_attribute(job_type_renderer_text, "text", 0)

        job_type_vbox.pack_start(self.job_type_label, False, False, 0)
        job_type_vbox.pack_start(self.job_type_combo, False, False, 0)

        job_type_hbox = Gtk.HBox()
        job_type_hbox.pack_start(job_type_vbox, False, True, 0)

        self.design_check = Gtk.CheckButton(
            label="Design", valign=Gtk.Align.END, margin_start=10
        )
        self.design_check.connect("toggled", self.on_design_check_toggled)

        self.comment_label = GuiUtils.create_label("Comment", "__comment-label")
        self.comment_input = GuiUtils.create_str_text(None, self.on_comment_changed)

        comment_hbox = Gtk.HBox()
        comment_hbox.pack_start(self.comment_label, False, True, 0)
        comment_hbox.pack_start(self.comment_input, False, True, 0)

        comment_vbox = Gtk.VBox()
        comment_vbox.pack_start(comment_hbox, False, True, 0)

        self.head_box = Gtk.HBox()
        self.head_box.pack_start(job_type_hbox, False, True, 0)
        self.head_box.pack_end(comment_vbox, False, True, 0)

        # Maximum Number of Defects初期化
        self.maximum_number_of_defects = _MaximumNumberOfDefects(self.job_type_combo)

        # Design Type初期化
        self.design_type_vbox = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        self.design_type_label = Gtk.Label(
            name="designTypeLabel", label="Design Type", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.design_type_label, "__titileLabel")
        self.design_type_list = Gtk.ListStore(str, int, int)
        design_types = [
            ("Imported", 0, 100),
            ("Custom", 1, 213),
        ]
        for item in design_types:
            self.design_type_list.append(item)

        self.design_type_combo = Gtk.ComboBox.new_with_model(self.design_type_list)
        self.design_type_combo.connect("changed", self.on_design_type_combo_changed)
        GuiUtils.set_CSS_ClassName(self.design_type_combo, "__inner-combobox")
        design_type_renderer_text = Gtk.CellRendererText()
        self.design_type_combo.pack_start(design_type_renderer_text, True)
        self.design_type_combo.add_attribute(design_type_renderer_text, "text", 0)
        self.design_type_vbox.pack_start(self.design_type_label, False, False, 0)
        self.design_type_vbox.pack_start(self.design_type_combo, False, False, 0)

        # Upload初期化
        self.upload = UploadParam()
        upload_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        upload_box.add(upload_label := Gtk.Label(label="Upload", xalign=0))
        upload_box.add(self.upload.widget)
        GuiUtils.set_CSS_ClassName(upload_label, "__titileLabel")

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
        self.msg_scrolledwindow = Gtk.ScrolledWindow(height_request=110)
        self.msg_scrolledwindow.set_hexpand(True)
        self.msg_scrolledwindow.set_vexpand(True)

        self.msg_textview = Gtk.TextView()
        self.msg_textview.set_property("editable", False)
        self.text_buffer = self.msg_textview.get_buffer()
        self.text_buffer.set_text("")
        self.msg_scrolledwindow.add(self.msg_textview)
        message_vbox.pack_start(self.message_label, False, False, 0)
        message_vbox.pack_start(self.msg_scrolledwindow, True, True, 0)

        self.grid.attach(self.head_box, 0, 0, 1, 1)
        self.grid.attach(self.maximum_number_of_defects.widget, 0, 1, 1, 1)
        self.grid.attach(self.grid_design, 0, 2, 1, 1)
        self.grid.attach(upload_box, 0, 3, 1, 1)
        self.grid.attach(self.buttonbox, 0, 4, 1, 1)
        self.grid.attach(message_vbox, 0, 5, 1, 1)

        self.grid_design.attach(self.design_type_vbox, 0, 0, 1, 1)

        self.add(self.grid)

        self.show_init_display_imp(self)
        self.show_init_display_csm(self)

        # css適用
        context = self.get_style_context()
        context.add_provider_for_screen(
            self.get_screen(), provider, Gtk.STYLE_PROVIDER_PRIORITY_USER
        )

    def show_init_display_imp(self, _widget):
        self.vbox_imp = Gtk.VBox()
        self.grid_imp = Gtk.Grid(column_spacing=2, row_spacing=2)

        # Layout Setting初期化
        self.layout_setting_label = Gtk.Label(
            name="layoutSettingLabel", label="Layout Setting", xalign=0
        )
        self.layout_setting_label.set_size_request(650, 10)
        GuiUtils.set_CSS_ClassName(self.layout_setting_label, "__titileLabel")
        self.design_data_list = Gtk.ListStore(str)

        self.layout_set_hbox = Gtk.HBox(spacing=1)
        self.design_data_vbox = Gtk.VBox()
        self.design_data_hbox = Gtk.HBox()
        self.design_data_label = Gtk.Label(label="Design Data", xalign=0)
        GuiUtils.set_CSS_ClassName(self.design_data_label, "__inner-titileLabel-v")
        self.design_data_input = Gtk.Entry()
        self.design_data_input.set_size_request(300, 10)
        self.design_data_input.connect(
            "focus_in_event", GuiUtils.on_numberField_foucs_in_event
        )
        self.design_data_input.connect(
            "focus_out_event", self.on_design_text_changed, None
        )

        self.design_data_select_button = Gtk.Button(label="...")
        GuiUtils.set_CSS_ClassName(self.design_data_select_button, "__inner-button")
        self.design_data_select_button.connect(
            "clicked", self.on_design_select_buton_click
        )
        self.design_data_select_button.set_size_request(20, 1)

        self.design_data_hbox.pack_start(self.design_data_input, False, False, 0)
        self.design_data_hbox.pack_start(
            self.design_data_select_button, False, False, 0
        )

        self.design_data_vbox.pack_start(self.design_data_label, False, False, 0)
        self.design_data_vbox.pack_start(self.design_data_hbox, False, False, 0)

        self.cell_name_vbox = Gtk.VBox()
        self.cell_name_label = Gtk.Label(label="Cell Name", xalign=0)
        GuiUtils.set_CSS_ClassName(self.cell_name_label, "__inner-titileLabel-v")
        self.cell_name_input = Gtk.Entry()
        self.cell_name_input.connect(
            "focus_in_event", GuiUtils.on_numberField_foucs_in_event
        )
        self.cell_name_input.connect(
            "focus_out_event", self.on_cell_name_text_changed, None
        )

        self.cell_name_vbox.pack_start(self.cell_name_label, False, False, 0)
        self.cell_name_vbox.pack_start(self.cell_name_input, False, False, 0)
        self.layout_set_hbox.pack_start(self.design_data_vbox, False, False, 0)
        self.layout_set_hbox.pack_start(self.cell_name_vbox, False, False, 0)

        # Offset for Design Coordinate初期化
        self.offset_label = Gtk.Label(
            name="offsetLabel", label="Offset for Design Coordinate", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.offset_label, "__titileLabel")
        self.offset_x_label = Gtk.Label(
            name="offsetXLabel", label="Offset X [um]:", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.offset_x_label, "__inner-titileLabel")
        self.offset_y_label = Gtk.Label(
            name="offsetYLabel", label="Offset Y [um]:", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.offset_y_label, "__inner-titileLabel")
        self.offset_x_input = Gtk.Entry()
        GuiUtils.add_validprop(
            self.offset_x_input,
            -30000000,
            30000000,
            3,
            True,
            GuiUtils.check_input_value,
        )
        setattr(self.offset_x_input, "validMethod___", "check_offset_x")
        setattr(self.offset_x_input, "validClass___", CheckDesign)

        self.offset_y_input = Gtk.Entry()
        GuiUtils.add_validprop(
            self.offset_y_input,
            -30000000,
            30000000,
            3,
            True,
            GuiUtils.check_input_value,
        )
        setattr(self.offset_y_input, "validMethod___", "check_offset_y")
        setattr(self.offset_y_input, "validClass___", CheckDesign)

        offset_x_hbox = Gtk.HBox()
        offset_y_hbox = Gtk.HBox()
        offset_x_hbox.pack_start(self.offset_x_label, True, True, 0)
        offset_x_hbox.pack_start(self.offset_x_input, True, True, 0)
        offset_y_hbox.pack_start(self.offset_y_label, True, True, 0)
        offset_y_hbox.pack_start(self.offset_y_input, True, True, 0)

        # Design Layer初期化
        self.design_layer_label = Gtk.Label(
            name="designLayerLabel", label="Design Layer", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.design_layer_label, "__titileLabel")
        self.add_image = Gtk.Image.new_from_file(
            os.path.join(os.path.dirname(__file__), "resource/add.gif")
        )
        self.add_image2 = Gtk.Image.new_from_file(
            os.path.join(os.path.dirname(__file__), "resource/add.gif")
        )
        self.delete_image = Gtk.Image.new_from_file(
            os.path.join(os.path.dirname(__file__), "resource/delete.gif")
        )

        self.design_layer_toolbar = Gtk.Toolbar()
        # Add Layer ID Button
        self.add_layer_id_button = Gtk.ToolButton(
            icon_widget=self.add_image, label="Add Layer ID"
        )
        self.add_layer_id_button.set_is_important(True)
        self.add_layer_id_button.connect("clicked", self.on_click_add_layer_id)
        self.design_layer_toolbar.insert(self.add_layer_id_button, 0)
        # Add Layer Button
        self.add_layer_button = Gtk.ToolButton(
            icon_widget=self.add_image2, label="Add Layer"
        )
        self.add_layer_button.set_is_important(True)
        self.add_layer_button.connect("clicked", self.on_click_add_layer)
        self.design_layer_toolbar.insert(self.add_layer_button, 1)

        # Add Layer Button
        self.delete_button = Gtk.ToolButton(
            icon_widget=self.delete_image, label="Delete"
        )
        self.delete_button.set_is_important(True)
        self.delete_button.connect("clicked", self.on_click_delete_layer)
        self.design_layer_toolbar.insert(self.delete_button, 2)

        # Addボタン活性状態の初期化
        self.add_layer_id_button.set_sensitive(True)
        self.add_layer_button.set_sensitive(False)
        self.delete_button.set_sensitive(False)

        # TreeView初期化
        self.design_layer_store = Gtk.ListStore(str, str, str, str, int)
        self.design_layer_treeview = Gtk.TreeView.new_with_model(
            self.design_layer_store
        )

        self.type_list = Gtk.ListStore(str, int)
        types = [("Target", 0), ("Lower", 1), ("Lower2", 2), ("Reference", 3)]
        for item in types:
            self.type_list.append(item)

        self.tone_list = Gtk.ListStore(str, int)
        tones = [("Clear", 0), ("Dark", 1)]
        for item in tones:
            self.tone_list.append(item)

        self.process_list = Gtk.ListStore(str, int)
        processes = [("Normal", 0), ("Cutting", 1)]
        for item in processes:
            self.process_list.append(item)

        self.renderer_text_layer_id = Gtk.CellRendererText(ypad=3)
        GuiUtils.add_validprop(
            self.renderer_text_layer_id,
            0,
            2147483647,
            0,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_layer_id.set_property("editable", True)
        self.renderer_text_layer_id.connect("edited", self.on_layer_id_text_changed)
        self.renderer_text_layer_id.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.column_text_layer_id = Gtk.TreeViewColumn(
            "\nLayer ID", self.renderer_text_layer_id, text=0
        )
        self.column_text_layer_id.set_min_width(100)
        self.design_layer_treeview.append_column(self.column_text_layer_id)

        self.renderer_combo_type = Gtk.CellRendererCombo()
        self.renderer_combo_type.set_property("editable", True)
        self.renderer_combo_type.set_property("model", self.type_list)
        self.renderer_combo_type.set_property("text-column", 0)
        self.renderer_combo_type.set_property("has-entry", False)
        self.renderer_combo_type.connect("edited", self.on_type_combo_selchanged)
        self.column_combo_type = Gtk.TreeViewColumn(
            "\nType", self.renderer_combo_type, text=1
        )
        self.column_combo_type.set_min_width(90)
        self.design_layer_treeview.append_column(self.column_combo_type)

        self.renderer_combo_tone = Gtk.CellRendererCombo()
        self.renderer_combo_tone.set_property("editable", True)
        self.renderer_combo_tone.set_property("model", self.tone_list)
        self.renderer_combo_tone.set_property("text-column", 0)
        self.renderer_combo_tone.set_property("has-entry", False)
        self.renderer_combo_tone.connect("edited", self.on_tone_combo_selchanged)
        self.column_combo_tone = Gtk.TreeViewColumn(
            "\nTone", self.renderer_combo_tone, text=2
        )
        self.column_combo_tone.set_min_width(60)
        self.design_layer_treeview.append_column(self.column_combo_tone)

        self.renderer_combo_process = Gtk.CellRendererCombo()
        self.renderer_combo_process.set_property("editable", True)
        self.renderer_combo_process.set_property("model", self.process_list)
        self.renderer_combo_process.set_property("text-column", 0)
        self.renderer_combo_process.set_property("has-entry", False)
        self.renderer_combo_process.connect("edited", self.on_process_combo_selchanged)
        self.column_combo_process = Gtk.TreeViewColumn(
            "\nProcess", self.renderer_combo_process, text=3
        )
        self.column_combo_process.set_min_width(70)
        self.design_layer_treeview.append_column(self.column_combo_process)
        self.design_layer_treeview.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )

        # ２つのListStoreを使用して１つの表とする
        self.design_layer_store2 = Gtk.ListStore(int, int, int, int)

        self.design_layer_treeview2 = Gtk.TreeView.new_with_model(
            self.design_layer_store2
        )

        self.renderer_text_layer_no = Gtk.CellRendererText(ypad=3)
        GuiUtils.add_validprop(
            self.renderer_text_layer_no,
            0,
            2147483647,
            0,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_layer_no.set_property("editable", True)
        self.renderer_text_layer_no.connect("edited", self.on_layer_no_text_changed)
        self.renderer_text_layer_no.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.column_text_layer_no = Gtk.TreeViewColumn(
            "\nLayer No", self.renderer_text_layer_no, text=0
        )
        self.column_text_layer_no.set_min_width(100)
        self.design_layer_treeview2.append_column(self.column_text_layer_no)

        self.renderer_text_data_type = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_data_type,
            0,
            2147483647,
            0,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_data_type.set_property("editable", True)
        self.renderer_text_data_type.connect("edited", self.on_data_type_text_changed)
        self.renderer_text_data_type.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.column_text_data_type = Gtk.TreeViewColumn(
            "\nData Type", self.renderer_text_data_type, text=1
        )
        self.column_text_data_type.set_min_width(100)
        self.design_layer_treeview2.append_column(self.column_text_data_type)

        renderer_text_filter_dilation_x = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            renderer_text_filter_dilation_x,
            -100,
            100,
            0,
            True,
            GuiUtils.check_input_value,
        )
        renderer_text_filter_dilation_x.set_property("editable", True)
        renderer_text_filter_dilation_x.connect(
            "edited", self.on_filter_dilation_text_changed, 2
        )
        renderer_text_filter_dilation_x.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )

        renderer_text_filter_dilation_y = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            renderer_text_filter_dilation_y,
            -100,
            100,
            0,
            True,
            GuiUtils.check_input_value,
        )
        renderer_text_filter_dilation_y.set_property("editable", True)
        renderer_text_filter_dilation_y.connect(
            "edited", self.on_filter_dilation_text_changed, 3
        )
        renderer_text_filter_dilation_y.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )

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
        column_filter_dilation.add_attribute(
            renderer_text_filter_dilation_x, "text", 2
        )
        column_filter_dilation.pack_start(renderer_text_filter_dilation_y, True)
        column_filter_dilation.add_attribute(
            renderer_text_filter_dilation_y, "text", 3
        )
        column_filter_dilation.set_min_width(100)
        self.design_layer_treeview2.append_column(column_filter_dilation)

        self.design_layer_treeview2.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )

        # Layer関連List用のScrollコンテナー作成
        design_layer_scroll1 = Gtk.ScrolledWindow(
            vexpand=False,
            valign=Gtk.Align.START,
            propagate_natural_height=True,
            max_content_height=140,
            min_content_height=140,
        )
        design_layer_scroll1.add(self.design_layer_treeview)
        design_layer_scroll1.add_events(Gdk.EventMask.SCROLL_MASK)
        # Scrollを同期するために、垂直Adjustmentを取得し、イベントを割り付ける
        self.scroll1_adjust = design_layer_scroll1.get_vadjustment()
        self.scroll1_adjust.connect("value-changed", self.on_scroll_layer_id__)

        design_layer_scroll2 = Gtk.ScrolledWindow(
            vexpand=False,
            valign=Gtk.Align.START,
            propagate_natural_height=True,
            max_content_height=140,
            min_content_height=140,
        )
        design_layer_scroll2.add(self.design_layer_treeview2)
        design_layer_scroll2.add_events(Gdk.EventMask.SCROLL_MASK)
        # Scrollを同期するために、垂直Adjustmentを取得し、イベントを割り付ける
        self.scroll2_adjust = design_layer_scroll2.get_vadjustment()
        self.scroll2_adjust.connect("value-changed", self.on_scroll_layer_no__)

        self.hbox_layer_setting = Gtk.HBox(spacing=1)
        self.hbox_layer_setting.pack_start(design_layer_scroll1, True, True, 0)
        self.hbox_layer_setting.pack_start(design_layer_scroll2, True, True, 0)

        # TreeView選択変更
        self.select = self.design_layer_treeview.get_selection()
        self.select.connect("changed", self.on_treeview_selection_changed)

        self.select = self.design_layer_treeview2.get_selection()
        self.select.connect("changed", self.on_treeview2_selection_changed)

        # ウィジェット設定
        self.grid_imp.attach(self.layout_setting_label, 0, 2, 25, 1)
        self.grid_imp.attach(self.layout_set_hbox, 0, 3, 25, 1)
        self.grid_imp.attach(self.offset_label, 0, 4, 25, 1)
        self.grid_imp.attach(offset_x_hbox, 0, 5, 10, 1)
        self.grid_imp.attach(offset_y_hbox, 0, 6, 10, 1)
        self.grid_imp.attach(self.design_layer_label, 0, 7, 25, 1)
        self.grid_imp.attach(self.design_layer_toolbar, 0, 8, 25, 1)
        self.grid_imp.attach(self.hbox_layer_setting, 0, 9, 25, 1)
        self.vbox_imp.pack_start(self.grid_imp, True, True, 0)

    def show_init_display_csm(self, _widget):
        self.vbox_csm = Gtk.VBox()
        self.grid_csm = Gtk.Grid(column_spacing=2, row_spacing=2)

        # Layout Setting初期化
        self.manual_layout_setting_label = Gtk.Label(
            name="manualLayoutSettingLabel", label="Manual Layout Setting", xalign=0
        )
        GuiUtils.set_CSS_ClassName(self.manual_layout_setting_label, "__titileLabel")

        self.category_list = Gtk.ListStore(str, int)
        categories = [("V-Line", 1), ("H-Line", 2), ("Hole", 3)]
        for item in categories:
            self.category_list.append(item)

        self.tone_list = Gtk.ListStore(str, int)
        tones = [("Clear", 0), ("Dark", 1)]
        for item in tones:
            self.tone_list.append(item)

        self.manual_layout_setting_store = Gtk.ListStore(
            str, str, str, str, str, str, str, str
        )

        self.manual_layout_setting_treeview = Gtk.TreeView(
            model=self.manual_layout_setting_store
        )
        self.manual_layout_setting_treeview.set_property(
            "enable_grid_lines", Gtk.TreeViewGridLines.BOTH
        )
        self.manual_layout_setting_treeview.set_activate_on_single_click(True)
        self.manual_layout_setting_treeview.connect(
            "row-activated", self.on_row_activated
        )
        self.manual_layout_setting_treeview.connect(
            "cursor-changed", self.on_cursor_changed
        )

        self.renderer_combo_category = Gtk.CellRendererCombo()
        self.renderer_combo_category.set_property("editable", True)
        self.renderer_combo_category.set_property("model", self.category_list)
        self.renderer_combo_category.set_property("text-column", 0)
        self.renderer_combo_category.set_property("has-entry", False)
        self.renderer_combo_category.connect(
            "edited", self.on_category_combo_selchanged
        )
        self.column_combo_category = Gtk.TreeViewColumn(
            "Category", self.renderer_combo_category, text=0
        )
        self.manual_layout_setting_treeview.append_column(self.column_combo_category)

        self.renderer_combo_tone = Gtk.CellRendererCombo()
        self.renderer_combo_tone.set_property("editable", True)
        self.renderer_combo_tone.set_property("model", self.tone_list)
        self.renderer_combo_tone.set_property("text-column", 0)
        self.renderer_combo_tone.set_property("has-entry", False)
        self.renderer_combo_tone.connect("edited", self.on_manual_tone_combo_selchanged)
        self.column_combo_tone = Gtk.TreeViewColumn(
            "Tone", self.renderer_combo_tone, text=1
        )
        self.manual_layout_setting_treeview.append_column(self.column_combo_tone)

        self.renderer_text_size_x = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_size_x,
            0.01,
            1000.0,
            3,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_size_x.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_size_x.set_property("editable", True)
        self.renderer_text_size_x.connect(
            "edited", self.on_cell_text_changed, 2, "check_size_x"
        )
        self.column_text_size_x = Gtk.TreeViewColumn(
            "SizeX [nm]", self.renderer_text_size_x, text=2
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_size_x)

        self.renderer_text_size_y = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_size_y,
            0.01,
            1000.0,
            3,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_size_y.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_size_y.set_property("editable", True)
        self.renderer_text_size_y.connect(
            "edited", self.on_cell_text_changed, 3, "check_size_y"
        )
        self.column_text_size_y = Gtk.TreeViewColumn(
            "SizeY [nm]", self.renderer_text_size_y, text=3
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_size_y)

        self.renderer_text_pitch_x = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_pitch_x,
            0.01,
            1000.0,
            3,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_pitch_x.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_pitch_x.set_property("editable", True)
        self.renderer_text_pitch_x.connect(
            "edited", self.on_cell_text_changed, 4, "check_pitch_x"
        )
        self.column_text_pitch_x = Gtk.TreeViewColumn(
            "PitchX [nm]", self.renderer_text_pitch_x, text=4
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_pitch_x)

        self.renderer_text_pitch_y = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_pitch_y,
            0.01,
            1000.0,
            3,
            False,
            GuiUtils.check_input_value,
        )
        self.renderer_text_pitch_y.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_pitch_y.set_property("editable", True)
        self.renderer_text_pitch_y.connect(
            "edited", self.on_cell_text_changed, 5, "check_pitch_y"
        )
        self.column_text_pitch_y = Gtk.TreeViewColumn(
            "PitchY [nm]", self.renderer_text_pitch_y, text=5
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_pitch_y)

        self.renderer_text_shift_x = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_shift_x, 0, 1000.0, 3, False, GuiUtils.check_input_value
        )
        self.renderer_text_shift_x.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_shift_x.set_property("editable", True)
        self.renderer_text_shift_x.connect(
            "edited", self.on_cell_text_changed, 6, "check_shift_x"
        )
        self.column_text_shift_x = Gtk.TreeViewColumn(
            "ShiftX [nm]", self.renderer_text_shift_x, text=6
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_shift_x)

        self.renderer_text_shift_y = Gtk.CellRendererText()
        GuiUtils.add_validprop(
            self.renderer_text_shift_y, 0, 1000.0, 3, False, GuiUtils.check_input_value
        )
        self.renderer_text_shift_y.connect(
            "editing-started", GuiUtils.on_cell_number_editing_start
        )
        self.renderer_text_shift_y.set_property("editable", True)
        self.renderer_text_shift_y.connect(
            "edited", self.on_cell_text_changed, 7, "check_shift_y"
        )
        self.column_text_shift_y = Gtk.TreeViewColumn(
            "ShiftY [nm]", self.renderer_text_shift_y, text=7
        )
        self.manual_layout_setting_treeview.append_column(self.column_text_shift_y)

        # ウィジェット設定
        self.grid_csm.attach(self.manual_layout_setting_label, 0, 2, 25, 1)
        self.grid_csm.attach(self.manual_layout_setting_treeview, 0, 3, 25, 1)
        self.vbox_csm.pack_start(self.grid_csm, True, True, 0)

    def on_job_type_combo_selchanged(self, _widget):
        tree_iter = self.job_type_combo.get_active_iter()
        if tree_iter is not None:
            model = self.job_type_combo.get_model()
            item = model[tree_iter][0]

            if item == "Camera":
                self.head_box.remove(self.design_check)
                self.grid.remove(self.grid_design)
            else:
                if item in ("Matching", "Trainable D2DB"):
                    self.head_box.remove(self.design_check)
                else:
                    if self.design_check.get_parent() is None:
                        self.head_box.pack_start(self.design_check, False, True, 0)

                if self.grid.get_child_at(0, 2) is None:
                    self.grid.attach(self.grid_design, 0, 2, 25, 1)

            design_available = has_design(item, self.design_check.get_active())
            self.grid_design.set_sensitive(design_available)
            self.upload.set_output_design_based_defect_coords_sensitive(design_available)

            self.show_all()

    def on_design_check_toggled(self, toggle):
        iter_ = self.job_type_combo.get_active_iter()
        job_type = self.job_type_combo.get_model()[iter_][0] if iter_ else None
        design_available = has_design(job_type, toggle.get_active())

        self.grid_design.set_sensitive(design_available)
        self.upload.set_output_design_based_defect_coords_sensitive(design_available)

    def on_comment_changed(self, widget, _event, _callback_func):
        text = widget.get_text()
        if not getattr(CheckDesign, "check_comment")(text):
            widget.set_text(widget.editBfValue___)

    def on_design_type_combo_changed(self, _widget):
        item = GuiUtils.get_combo_value(self.design_type_combo)
        if item is not None:
            if item == "Imported":
                self.grid_design.remove(self.vbox_csm)
                self.grid_design.attach(self.vbox_imp, 0, 1, 25, 1)

            if item == "Custom":
                self.grid_design.remove(self.vbox_imp)
                self.grid_design.attach(self.vbox_csm, 0, 1, 25, 1)
            self.show_all()

    def on_click_add_layer_id(self, _widget):
        (model, iter) = self.design_layer_treeview.get_selection().get_selected()
        # LayerIDの選択がない場合
        if iter is None:
            self.design_layer_store.append(("0", "Target", "Clear", "Normal", 1))
            self.design_layer_store2.append((0, 0, 0, 0))
        # LayerIDの選択がある場合
        else:
            path = model.get_path(iter)
            total = model.get_value(iter, 4)
            for co in range(total):
                pos = path[0] + co
                dest_pos = path[0] + total + co

                self.design_layer_store.insert(
                    dest_pos,
                    (
                        self.design_layer_store[pos][0],
                        self.design_layer_store[pos][1],
                        self.design_layer_store[pos][2],
                        self.design_layer_store[pos][3],
                        self.design_layer_store[pos][4],
                    ),
                )
                self.design_layer_store2.insert(
                    dest_pos,
                    (
                        self.design_layer_store2[pos][0],
                        self.design_layer_store2[pos][1],
                        self.design_layer_store2[pos][2],
                        self.design_layer_store2[pos][3],
                    ),
                )

    def get_layer_id_root_pos(self, pos):
        root_pos = pos
        while self.design_layer_store[root_pos][4] == 0:
            root_pos -= 1
        return root_pos

    def on_click_add_layer(self, _widget):
        (model, iter) = self.design_layer_treeview2.get_selection().get_selected()
        if iter is None:
            return
        path = model.get_path(iter)
        pos = path[0]
        dest_pos = path[0] + 1
        self.design_layer_store.insert(dest_pos, ("", "", "", "", 0))
        self.design_layer_store2.insert(
            dest_pos,
            (
                self.design_layer_store2[pos][0],
                self.design_layer_store2[pos][1],
                self.design_layer_store2[pos][2],
                self.design_layer_store2[pos][3],
            ),
        )
        root_pos = self.get_layer_id_root_pos(pos)
        # LowNo配列数をインクリメント
        self.design_layer_store[root_pos][4] += 1

    def on_click_delete_layer(self, _widget):
        (model, id_iter) = self.design_layer_treeview.get_selection().get_selected()
        # LayerIDの選択がない場合
        if id_iter is not None:
            path = model.get_path(id_iter)
            total = model.get_value(id_iter, 4)
            no_iter = self.design_layer_store2[path[0]].iter
            for _co in range(total):
                self.design_layer_store.remove(id_iter)
                self.design_layer_store2.remove(no_iter)
        else:
            (
                model,
                no_iter,
            ) = self.design_layer_treeview2.get_selection().get_selected()
            path = model.get_path(no_iter)
            root_pos = self.get_layer_id_root_pos(path[0])
            layer_id_pos = path[0]
            # LowNo配列数をデクリメント
            self.design_layer_store[root_pos][4] -= 1
            if self.design_layer_store[root_pos][4] > 0 and root_pos == path[0]:
                layer_id_pos += 1
            id_iter = self.design_layer_store[layer_id_pos].iter
            self.design_layer_store.remove(id_iter)
            self.design_layer_store2.remove(no_iter)
        self.design_layer_treeview.get_selection().unselect_all()
        self.design_layer_treeview2.get_selection().unselect_all()

    def on_ok_clicked(self, _widget):
        try:
            validated = CommonRecipe.model_validate(
                self.get_parameter()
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

        file_path = os.path.join(self.param_file_dir, Consts.COMMON_PARAM_FILE_NAME)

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

    def on_design_text_changed(self, widget, _event, _callback_func):
        text = widget.get_text()
        if not GuiUtils.check_str_value(text, CheckDesign, "check_design_data"):
            widget.set_text(widget.editBfValue___)

    def on_cell_name_text_changed(self, widget, _event, _callback_func):
        text = widget.get_text()
        if not GuiUtils.check_str_value(text, CheckDesign, "check_cell_name"):
            widget.set_text(widget.editBfValue___)

    def on_design_select_buton_click(self, _widget):
        dialog = DialogExample(self)
        response = dialog.run()

        if response == Gtk.ResponseType.OK:
            if dialog.select_item is not None:
                self.design_data_input.set_text(dialog.select_item)
        elif response == Gtk.ResponseType.CANCEL:
            pass

        dialog.destroy()

    def on_layer_id_text_changed(self, _widget, path, text):
        if GuiUtils.check_int_value(text, CheckDesign, "check_layer_id"):
            self.design_layer_store[path][0] = str(int(text))

    def on_type_combo_selchanged(self, _widget, path, text):
        self.design_layer_store[path][1] = text

    def on_tone_combo_selchanged(self, _widget, path, text):
        self.design_layer_store[path][2] = text

    def on_process_combo_selchanged(self, _widget, path, text):
        self.design_layer_store[path][3] = text

    def on_layer_no_text_changed(self, _widget, path, text):
        if GuiUtils.check_int_value(text, CheckDesign, "check_layer_no"):
            self.design_layer_store2[path][0] = int(text)

    def on_data_type_text_changed(self, _widget, path, text):
        if GuiUtils.check_int_value(text, CheckDesign, "check_data_type"):
            self.design_layer_store2[path][1] = int(text)

    def on_filter_dilation_text_changed(self, _widget, path, text, column):
        if GuiUtils.check_int_value(text, CheckDesign, "check_filter_dilation"):
            self.design_layer_store2[path][column] = int(text)

    def on_treeview_selection_changed(self, selection):
        (model, iter) = selection.get_selected()
        if iter is None:
            self.set_layer_edit_button_enabled()
            return
        move = False
        while iter is not None:
            editable_w = model.get_value(iter, 4)
            if editable_w:
                break
            move = True
            iter = model.iter_previous(iter)
        if move:
            if iter is not None:
                selection.select_iter(iter)
        else:
            self.set_layer_edit_button_enabled()
            self.design_layer_treeview2.get_selection().unselect_all()

    def on_treeview2_selection_changed(self, selection):
        (model, iter) = selection.get_selected()
        if iter is None:
            self.set_layer_edit_button_enabled()
            return
        self.design_layer_treeview.get_selection().unselect_all()
        self.set_layer_edit_button_enabled()

    def set_layer_edit_button_enabled(self):
        (model, id_iter) = self.design_layer_treeview.get_selection().get_selected()
        (model, no_iter) = self.design_layer_treeview2.get_selection().get_selected()
        self.add_layer_id_button.set_sensitive(no_iter is None)
        self.add_layer_button.set_sensitive(no_iter is not None)
        self.delete_button.set_sensitive((id_iter is not None) or (no_iter is not None))

    # TreeViewの行選択の解除関数1
    def on_row_activated(self, widget, path, column):
        widget.set_cursor(path, column, True)
        widget.get_selection().unselect_all()

    # TreeViewの行選択の解除関数2
    def on_cursor_changed(self, widget):
        widget.get_selection().unselect_all()

    def set_enable_custom_param_ctrls(self, category):
        if category == "V-Line":
            self.renderer_text_size_x.set_property("editable", True)
            self.renderer_text_pitch_x.set_property("editable", True)
            self.renderer_text_shift_x.set_property("editable", True)
            self.renderer_text_size_y.set_property("editable", False)
            self.renderer_text_pitch_y.set_property("editable", False)
            self.renderer_text_shift_y.set_property("editable", False)
        if category == "H-Line":
            self.renderer_text_size_x.set_property("editable", False)
            self.renderer_text_pitch_x.set_property("editable", False)
            self.renderer_text_shift_x.set_property("editable", False)
            self.renderer_text_size_y.set_property("editable", True)
            self.renderer_text_pitch_y.set_property("editable", True)
            self.renderer_text_shift_y.set_property("editable", True)
        if category == "Hole":
            self.renderer_text_size_x.set_property("editable", True)
            self.renderer_text_pitch_x.set_property("editable", True)
            self.renderer_text_shift_x.set_property("editable", True)
            self.renderer_text_size_y.set_property("editable", True)
            self.renderer_text_pitch_y.set_property("editable", True)
            self.renderer_text_shift_y.set_property("editable", True)

    def on_category_combo_selchanged(self, _widget, path, text):
        self.manual_layout_setting_store[path][0] = text
        self.set_enable_custom_param_ctrls(text)

    def on_manual_tone_combo_selchanged(self, _widget, path, text):
        self.manual_layout_setting_store[path][1] = text

    def on_cell_text_changed(self, _widget, path, text, index, validiation_method_nm):
        if GuiUtils.check_float_value(text, CheckDesign, validiation_method_nm):
            self.manual_layout_setting_store[path][index] = GuiUtils.format_float_str(
                text, 3
            )

    def on_scroll_layer_no__(self, adjustment):
        self.scroll1_adjust.set_value(adjustment.get_value())

    def on_scroll_layer_id__(self, adjustment):
        self.scroll2_adjust.set_value(adjustment.get_value())

    """
     指定されたパラメータを画面に設定する
    """

    def set_disp_parameter(self, param):
        # jobType
        value = GuiUtils.getJsonParam(param, self.init_default, "jobType")
        default = self.init_default.jobType
        value = GuiUtils.get_model_value(self.job_type_list, value, 1, 0, default)
        GuiUtils.set_combo_value(self.job_type_combo, value, 0)

        value = GuiUtils.getJsonParam(param, self.init_default, "comment")
        default = self.init_default.comment
        self.comment_input.set_text(
            GuiUtils.get_disp_setting_param_str(
                value, CheckDesign, "check_comment", default
            )
        )

        self.maximum_number_of_defects.value = GuiUtils.getJsonParam(
            param, self.init_default, "numDefects"
        )

        temp_param = GuiUtils.getJsonParam(param, self.init_default, "design")
        temp_default = self.init_default.design

        # Design
        self.design_check.set_active(
            GuiUtils.getJsonParam(temp_param, temp_default, "enabled")
        )

        # Design Type
        value = GuiUtils.getJsonParam(temp_param, temp_default, "designType")
        default = temp_default.designType
        value = GuiUtils.get_model_value(self.design_type_list, value, 0, 0, default)
        GuiUtils.set_combo_value(self.design_type_combo, value, 0)

        # Layout Setting
        value = GuiUtils.getJsonParam(temp_param, temp_default, "designData")
        default = temp_default.designData
        self.design_data_input.set_text(
            GuiUtils.get_disp_setting_param_str(
                value, CheckDesign, "check_design_data", default
            )
        )
        value = GuiUtils.getJsonParam(temp_param, temp_default, "cellName")
        default = temp_default.cellName
        self.cell_name_input.set_text(
            GuiUtils.get_disp_setting_param_str(
                value, CheckDesign, "check_cell_name", default
            )
        )

        # Offset for Design Coordinate
        value = GuiUtils.getJsonParam(temp_param, temp_default, "offsetX")
        default = temp_default.offsetX
        self.offset_x_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckDesign, "check_offset_x", default, 3
            )
        )
        value = GuiUtils.getJsonParam(temp_param, temp_default, "offsetY")
        default = temp_default.offsetY
        self.offset_y_input.set_text(
            GuiUtils.get_disp_setting_param_float(
                value, CheckDesign, "check_offset_y", default, 3
            )
        )

        # Design Layer - Layer ID, Type, Tone, Process
        value_idd_layer = GuiUtils.getJsonParam(temp_param, temp_default, "designLayer")
        if not isinstance(value_idd_layer, list):
            value_idd_layer = []
        for layer_info in value_idd_layer:
            value_layers = (
                GuiUtils.getJsonParam(layer_info, Consts.DEFAULT_IDD_LAYER, "layers")
                if isinstance(layer_info, dict)
                else {}
            )
            for no, sub_info in enumerate(value_layers):
                if no == 0:
                    value_id = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "layerID"
                    )
                    value_type = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "type"
                    )
                    value_tone = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "tone"
                    )
                    value_process = GuiUtils.getJsonParam(
                        layer_info, Consts.DEFAULT_IDD_LAYER, "process"
                    )
                    default_id = Consts.DEFAULT_IDD_LAYER["layerID"]
                    default_type = Consts.DEFAULT_IDD_LAYER["type"]
                    default_tone = Consts.DEFAULT_IDD_LAYER["tone"]
                    default_process = Consts.DEFAULT_IDD_LAYER["process"]

                    self.design_layer_store.append(
                        (
                            GuiUtils.get_disp_setting_param_int(
                                value_id, CheckDesign, "check_layer_id", default_id
                            ),
                            GuiUtils.get_model_value(
                                self.type_list, value_type, 0, 0, default_type
                            ),
                            GuiUtils.get_model_value(
                                self.tone_list, value_tone, 0, 0, default_tone
                            ),
                            GuiUtils.get_model_value(
                                self.process_list,
                                value_process,
                                0,
                                0,
                                default_process,
                            ),
                            len(layer_info.layers),
                        )
                    )
                else:
                    self.design_layer_store.append(("", "", "", "", 0))

                value_no = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "layerNo"
                )
                value_data = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "dataType"
                )
                value_filter_dilation_x = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "filterDilationX"
                )
                value_filter_dilation_y = GuiUtils.getJsonParam(
                    sub_info, Consts.DEFAULT_LAYERS, "filterDilationY"
                )
                default_no = Consts.DEFAULT_LAYERS["layerNo"]
                default_data = Consts.DEFAULT_LAYERS["dataType"]
                default_filter_dilation_x = Consts.DEFAULT_LAYERS["filterDilationX"]
                default_filter_dilation_y = Consts.DEFAULT_LAYERS["filterDilationY"]

                self.design_layer_store2.append(
                    (
                        int(
                            GuiUtils.get_disp_setting_param_int(
                                value_no, CheckDesign, "check_layer_no", default_no
                            )
                        ),
                        int(
                            GuiUtils.get_disp_setting_param_int(
                                value_data,
                                CheckDesign,
                                "check_data_type",
                                default_data,
                            )
                        ),
                        int(
                            GuiUtils.get_disp_setting_param_int(
                                value_filter_dilation_x,
                                CheckDesign,
                                "check_filter_dilation",
                                default_filter_dilation_x,
                            )
                        ),
                        int(
                            GuiUtils.get_disp_setting_param_int(
                                value_filter_dilation_y,
                                CheckDesign,
                                "check_filter_dilation",
                                default_filter_dilation_y,
                            )
                        ),
                    )
                )

        # Manual Layout Setting - Category, Tone, SizeX, SizeY, PitchX, PitchY, ShiftX, ShiftY
        value_manual = GuiUtils.getJsonParam(temp_param, temp_default, "manualLayout")
        default_manual = temp_default.manualLayout

        value_category = GuiUtils.getJsonParam(value_manual, default_manual, "category")
        value_tone = GuiUtils.getJsonParam(value_manual, default_manual, "tone")
        value_size_x = GuiUtils.getJsonParam(value_manual, default_manual, "sizeX")
        value_size_y = GuiUtils.getJsonParam(value_manual, default_manual, "sizeY")
        value_pitch_x = GuiUtils.getJsonParam(value_manual, default_manual, "pitchX")
        value_pitch_y = GuiUtils.getJsonParam(value_manual, default_manual, "pitchY")
        value_shift_x = GuiUtils.getJsonParam(value_manual, default_manual, "shiftX")
        value_shift_y = GuiUtils.getJsonParam(value_manual, default_manual, "shiftY")
        default_category = default_manual.category
        default_tone = default_manual.tone
        default_size_x = default_manual.sizeX
        default_size_y = default_manual.sizeY
        default_pitch_x = default_manual.pitchX
        default_pitch_y = default_manual.pitchY
        default_shift_x = default_manual.shiftX
        default_shift_y = default_manual.shiftY

        category = GuiUtils.get_model_value(
            self.category_list, value_category, 0, 0, default_category
        )
        self.manual_layout_setting_store.append(
            [
                category,
                GuiUtils.get_model_value(
                    self.tone_list, value_tone, 0, 0, default_tone
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_size_x, CheckDesign, "check_size_x", default_size_x, 3
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_size_y, CheckDesign, "check_size_y", default_size_y, 3
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_pitch_x, CheckDesign, "check_pitch_x", default_pitch_x, 3
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_pitch_y, CheckDesign, "check_pitch_y", default_pitch_y, 3
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_shift_x, CheckDesign, "check_shift_x", default_shift_x, 3
                ),
                GuiUtils.get_disp_setting_param_float(
                    value_shift_y, CheckDesign, "check_shift_y", default_shift_y, 3
                ),
            ]
        )
        self.set_enable_custom_param_ctrls(category)

        # Upload
        self.upload.output_design_based_defect_coords = GuiUtils.getJsonParam(
            param, self.init_default, "outputDesignBasedDefectCoords"
        )
        self.upload.value = GuiUtils.getJsonParam(param, self.init_default, "upload")

    """
     指定されたパラメータを画面に設定する
    """

    def get_parameter(self):
        param = {
            "comment": self.comment_input.get_text(),
            "jobType": GuiUtils.get_combo_value(self.job_type_combo, 1),
            "numDefects": self.maximum_number_of_defects.value,
            "outputDesignBasedDefectCoords": self.upload.output_design_based_defect_coords,
            "upload": self.upload.value,
            "design": {
                "enabled": self.design_check.get_active(),
                "designType": GuiUtils.get_combo_value(self.design_type_combo, 0),
                "designData": self.design_data_input.get_text(),
                "cellName": self.cell_name_input.get_text(),
                "offsetX": float(self.offset_x_input.get_text()),
                "offsetY": float(self.offset_y_input.get_text()),
                "designLayer": [],
                "manualLayout": {
                    "category": GuiUtils.get_model_value(
                        self.category_list, self.manual_layout_setting_store[0][0], 0, 0
                    ),
                    "tone": GuiUtils.get_model_value(
                        self.tone_list, self.manual_layout_setting_store[0][1], 0, 0
                    ),
                    "sizeX": float(self.manual_layout_setting_store[0][2]),
                    "sizeY": float(self.manual_layout_setting_store[0][3]),
                    "pitchX": float(self.manual_layout_setting_store[0][4]),
                    "pitchY": float(self.manual_layout_setting_store[0][5]),
                    "shiftX": float(self.manual_layout_setting_store[0][6]),
                    "shiftY": float(self.manual_layout_setting_store[0][7]),
                },
            },
        }

        design_layer = param["design"]["designLayer"]
        idd_data_layer = None
        for i in range(len(self.design_layer_store)):
            if self.design_layer_store[i][4] > 0:
                idd_data_layer = {
                    "layerID": int(self.design_layer_store[i][0]),
                    "type": GuiUtils.get_model_value(
                        self.type_list, self.design_layer_store[i][1], 0, 0
                    ),
                    "tone": GuiUtils.get_model_value(
                        self.tone_list, self.design_layer_store[i][2], 0, 0
                    ),
                    "process": GuiUtils.get_model_value(
                        self.process_list, self.design_layer_store[i][3], 0, 0
                    ),
                    "layers": [],
                }
                design_layer.append(idd_data_layer)

            idd_data_layer["layers"].append(
                {
                    "layerNo": self.design_layer_store2[i][0],
                    "dataType": self.design_layer_store2[i][1],
                    "filterDilationX": self.design_layer_store2[i][2],
                    "filterDilationY": self.design_layer_store2[i][3],
                }
            )

        return param


if __name__ == "__main__":
    if os.environ.get("SSH_CONNECTION"):
        from logging.handlers import RotatingFileHandler

        logging.basicConfig(
            level=logging.INFO,
            format=(
                "%(levelname).1s, [%(asctime)-15s #%(process)s] "
                "%(levelname)5s -- common: %(message)s"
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

    if len(sys.argv) != 2:
        logging.error(f"\nArgument Error. [argc={len(sys.argv)}]")
        sys.exit(127)

    sys.path.insert(1, os.fspath(PurePath(__file__).parents[2] / "backend"))

    from Common.upload import UploadParam
    from mbmmi.recipe import Common as CommonRecipe

    relative_path = os.path.join(os.path.dirname(__file__), Consts.DEFAULT_DIR_PATH)
    common_path = os.path.join(hostdir, sys.argv[1], Consts.COMMON_PARAM_FILE_NAME)

    try:
        common = jsonReader()
        message: str | None = None

        if os.path.exists(common_path):
            common_json = common.loadJsonToDict(common_path)
            logging.info(f"Successfully loaded file: {common_path}")
        else:
            message = "Parameter File NotFound!! Use default"
            logging.error(f"\n{common_path}\n{message}")
            common_json = common.loadJsonFromData(
                CommonRecipe().model_dump_json(by_alias=True)
            )

        common_default_json = common.loadJsonFromData(
            CommonRecipe().model_dump_json(by_alias=True)
        )
    except Exception:
        logging.exception("load common")
        sys.exit(3)

    if common_json is None:
        logging.error(f"File load error!! File Path={common_path}")
        sys.exit(2)

    win = MyApp(common_json, common_default_json, common_path)

    # 整合性チェック
    try:
        CommonRecipe.model_validate(common_json)
    except ValidationError as exc:
        win.text_buffer.set_text(
            "".join(
                line
                for line in str(exc).splitlines(True)
                if "For further information visit https://errors.pydantic.dev/"
                not in line
            )
        )
    else:
        if message:
            win.text_buffer.set_text(message)

    win.set_disp_parameter(common_json)
    win.set_resizable(False)
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()
