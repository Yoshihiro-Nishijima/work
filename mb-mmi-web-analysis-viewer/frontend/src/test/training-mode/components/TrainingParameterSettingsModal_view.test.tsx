import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "TrainingParameterSettingsModal.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const dialogHandle = defineComponentCapture("Dialog", {
		testId: "dialog-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "DIALOG";
		},
		namespace: "TrainingParameterSettingsModal.test",
	});
	registerToGlobalRegistry(dialogHandle);
	return { ...actual, Dialog: dialogHandle.comp };
});

vi.mock("@mui/icons-material/Tune", () => ({
	default: () =>
		require("react").createElement("span", { "data-testid": "TuneIcon" }),
}));

import * as Elements from "~/components/elements";
import * as TitleBarWithCloseButton from "~/features/integrated-viewer-sfov-view/components/TitleBarWithCloseButton";
import * as ModelNameSetting from "~/features/training-mode/components/ModelNameSetting";
import { TrainingParameterSettingsModal } from "~/features/training-mode/components/TrainingParameterSettingsModal";
import * as TrainingTypeSelect from "~/features/training-mode/components/TrainingTypeSelect";
import * as useTrainingTypeParam from "~/features/training-mode/hooks/useTrainingTypeParam";
import * as ReExecuteTrainingButton from "~/features/training-param-setting/components/ReExecuteTrainingButton";
import * as TrainingParametersD2D from "~/features/training-param-setting/components/TrainingParametersD2D";
import * as TrainingParametersD2DB from "~/features/training-param-setting/components/TrainingParametersD2DB";

const useTrainingTypeParamSpy = vi.spyOn(
	useTrainingTypeParam,
	"useTrainingTypeParam",
);

const trainingTypeSelectSpy = vi.spyOn(
	TrainingTypeSelect,
	"TrainingTypeSelect",
);
trainingTypeSelectSpy.mockReturnValue(<div>TrainingTypeSelect</div>);
const modelNameSettingSpy = vi.spyOn(ModelNameSetting, "ModelNameSetting");
modelNameSettingSpy.mockReturnValue(<div>ModelNameSetting</div>);
const paramD2DSpy = vi.spyOn(TrainingParametersD2D, "TrainingParametersD2D");
paramD2DSpy.mockReturnValue(<div>TrainingParametersD2D</div>);
const paramD2DBSpy = vi.spyOn(TrainingParametersD2DB, "TrainingParametersD2DB");
paramD2DBSpy.mockReturnValue(<div>TrainingParametersD2DB</div>);
const titleBarSpy = vi.spyOn(
	TitleBarWithCloseButton,
	"TitleBarWithCloseButton",
);
titleBarSpy.mockReturnValue(<div>TitleBarWithCloseButton</div>);
const spacingSpy = vi.spyOn(Elements, "Spacing");
spacingSpy.mockReturnValue(<div>Spacing</div>);
const reExecuteTrainingButtonSpy = vi.spyOn(
	ReExecuteTrainingButton,
	"ReExecuteTrainingButton",
);
reExecuteTrainingButtonSpy.mockReturnValue(
	<div data-testid="reexecute">ReExecute</div>,
);

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

describe("TrainingParameterSettingsModal", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		resetGlobalCaptureRegistry(namespace);
		useTrainingTypeParamSpy.mockReset();
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("trainingType が D2D のとき、Set Parameters ボタンクリックで D2D パラメータダイアログが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamSpy.mockReturnValue({
			trainingType: "D2D",
			setTrainingType: vi.fn(),
		});
		render(<TrainingParameterSettingsModal />);

		// Act
		const button = screen.getByRole("button", { name: "Set Parameters" });
		await user.click(button);

		// Assert
		expect(trainingTypeSelectSpy).toBeCalled();
		expect(modelNameSettingSpy).toBeCalled();
		expect(paramD2DSpy).toBeCalled();
		expect(paramD2DBSpy).not.toBeCalled();
		expect(titleBarSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "parameter settings",
				sx: { textAlign: "Center" },
			}),
			{},
		);

		// TuneIcon, Spacing, Fieldsetのlegend, ReExecuteTrainingButton の検証
		expect(screen.queryByTestId("TuneIcon")).not.toBeNull();
		expect(spacingSpy).toBeCalled();
		expect(screen.queryByText("Training Parameters")).not.toBeNull();
		expect(reExecuteTrainingButtonSpy).toBeCalled();
	});

	test("trainingType が D2DB のとき、Set Parameters ボタンクリックで D2DB パラメータダイアログが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamSpy.mockReturnValue({
			trainingType: "D2DB",
			setTrainingType: vi.fn(),
		});
		render(<TrainingParameterSettingsModal />);

		// Act
		const button = screen.getByRole("button", { name: "Set Parameters" });
		await user.click(button);

		// Assert
		expect(trainingTypeSelectSpy).toBeCalled();
		expect(modelNameSettingSpy).toBeCalled();
		expect(paramD2DSpy).not.toBeCalled();
		expect(paramD2DBSpy).toBeCalled();
		expect(titleBarSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "parameter settings",
				sx: { textAlign: "Center" },
			}),
			{},
		);

		// TuneIcon, Spacing, Fieldsetのlegend, ReExecuteTrainingButton の検証
		expect(screen.queryByTestId("TuneIcon")).not.toBeNull();
		expect(spacingSpy).toBeCalled();
		expect(screen.queryByText("Training Parameters")).not.toBeNull();
		expect(reExecuteTrainingButtonSpy).toBeCalled();
	});

	test("ダイアログを開いた後、閉じるボタンをクリックするとダイアログが閉じること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamSpy.mockReturnValue({
			trainingType: "D2D",
			setTrainingType: vi.fn(),
		});
		render(<TrainingParameterSettingsModal />);

		// Act
		const button = screen.getByRole("button", { name: "Set Parameters" });
		await user.click(button);

		// ダイアログタイトルが TitleBar モックを通じて取得できること
		expect(titleBarSpy).toBeCalled();
		const onClickHandler = titleBarSpy.mock.calls[0][0].onClickEvent;

		// Assert: ダイアログが開いていることを先に確認
		const dialog = getFromGlobalRegistry("Dialog", namespace);
		const captured = dialog?.getCaptured() ?? [];
		const last = captured[captured.length - 1] as Record<string, unknown>;
		expect(last.open).toBe(true);

		// Act
		onClickHandler();

		// Assert: ダイアログのopenプロパティがfalseになること
		await waitFor(() => {
			const captured = dialog?.getCaptured() ?? [];
			const last = captured[captured.length - 1] as Record<string, unknown>;
			expect(last.open).toBe(false);
		});
	});
});
