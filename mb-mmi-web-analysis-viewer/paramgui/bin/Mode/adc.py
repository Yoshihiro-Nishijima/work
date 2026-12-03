from collections.abc import Callable, Collection, Mapping
from typing import Any

from gi.repository.Gtk import Box, Button, CheckButton, Entry, Orientation, Widget


class ADCModel:
    def __init__(
        self,
        adc_model_list_dialog_factory: Callable[
            [], Callable[[Callable[[str], Any]], None]
        ],
    ):
        self._check_button = CheckButton(label="ADC:")
        self._model_text = Entry(max_length=40, width_request=296)

        open_adc_model_list_dialog = adc_model_list_dialog_factory()
        self._model_button = Button(label="...")
        self._model_button.get_style_context().add_class("__v-model-button")
        self._model_button.connect(
            "clicked",
            lambda _: open_adc_model_list_dialog(self._model_text.set_text),
        )

        self._box = Box(
            orientation=Orientation.HORIZONTAL, margin_top=5, margin_bottom=5
        )
        self._box.add(self._check_button)
        self._box.add(self._model_text)
        self._box.add(self._model_button)

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def check_button(self) -> Widget:
        return self._check_button

    @property
    def model_text(self) -> Widget:
        return self._model_text

    @property
    def model_button(self) -> Widget:
        return self._model_button

    @property
    def checked(self) -> bool:
        return self._check_button.get_active()

    @checked.setter
    def checked(self, checked: True) -> None:
        self._check_button.set_active(checked)

    @property
    def model(self) -> str:
        return self._model_text.get_text()

    @model.setter
    def model(self, model: str) -> None:
        self._model_text.set_text(model)


class UploadDefectClasses:
    def __init__(self):
        self._box = Box(orientation=Orientation.VERTICAL, spacing=6)

        self._all_button = CheckButton(label="All")
        self._all_button.connect("toggled", self._on_all_checked)
        self._box.add(self._all_button)

        def class_button(no: int):
            btn = CheckButton(label=f"CAT{no}")
            btn.connect("toggled", self._on_class_checked)
            self._box.add(btn)
            return btn

        self._class_buttons = [
            class_button(1),
            class_button(2),
            class_button(3),
            class_button(4),
            class_button(5),
            class_button(6),
            class_button(7),
            class_button(8),
            class_button(9),
            class_button(10),
        ]

    @property
    def widget(self) -> Widget:
        return self._box

    @property
    def value(self) -> Collection[int]:
        return [no for no, btn in enumerate(self._class_buttons, 1) if btn.get_active()]

    @value.setter
    def value(self, nos: Collection[int]) -> None:
        nos = frozenset(no for no in nos if 0 < no <= 10)

        for no, btn in enumerate(self._class_buttons, 1):
            btn.handler_block_by_func(self._on_class_checked)
            btn.set_active(no in nos)
            btn.handler_unblock_by_func(self._on_class_checked)

        self._update_all_button_state(len(nos))

    def _on_all_checked(self, button: CheckButton) -> None:
        is_active = button.get_active()

        if button.get_inconsistent():
            button.set_inconsistent(False)
            button.handler_block_by_func(self._on_all_checked)
            button.set_active(True)
            button.handler_unblock_by_func(self._on_all_checked)
            is_active = True

        for btn in self._class_buttons:
            btn.handler_block_by_func(self._on_class_checked)
            btn.set_active(is_active)
            btn.handler_unblock_by_func(self._on_class_checked)

    def _on_class_checked(self, _: CheckButton) -> None:
        self._update_all_button_state(
            sum(int(btn.get_active()) for btn in self._class_buttons)
        )

    def _update_all_button_state(self, num_classes: int) -> None:
        match num_classes:
            case 0:
                self._all_button.set_inconsistent(False)
                self._all_button.handler_block_by_func(self._on_all_checked)
                self._all_button.set_active(False)
                self._all_button.handler_unblock_by_func(self._on_all_checked)
            case n if n == len(self._class_buttons):
                self._all_button.set_inconsistent(False)
                self._all_button.handler_block_by_func(self._on_all_checked)
                self._all_button.set_active(True)
                self._all_button.handler_unblock_by_func(self._on_all_checked)
            case _:
                self._all_button.set_inconsistent(True)


class ADCSetting:
    def __init__(
        self,
        adc_model_list_dialog_factory: Callable[
            [], Callable[[Callable[[str], Any]], None]
        ],
    ):
        self._model = ADCModel(adc_model_list_dialog_factory)
        self._upload_classes = UploadDefectClasses()

        self.set_sensitive(False)
        self._model.check_button.connect(
            "toggled", lambda checked: self.set_sensitive(checked.get_active())
        )

    @property
    def value(self) -> Mapping[str, Any]:
        return {
            "enabled": self._model.checked,
            "model": self._model.model,
            "uploadClasses": self._upload_classes.value,
        }

    @value.setter
    def value(self, value: Mapping[str, Any]) -> None:
        self._model.checked = value.get("enabled", False)
        self._model.model = value.get("model", "")
        self._upload_classes.value = value.get("uploadClasses") or [
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
        ]

    @property
    def model(self) -> ADCModel:
        return self._model

    @property
    def upload_classes(self) -> UploadDefectClasses:
        return self._upload_classes

    def set_sensitive(self, sensitive: bool):
        self._model.model_text.set_sensitive(sensitive)
        self._model.model_button.set_sensitive(sensitive)
        self._upload_classes.widget.set_sensitive(sensitive)
