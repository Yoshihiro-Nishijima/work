import { cleanup, render, screen } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
	vitest,
} from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// このテストファイル専用の名前空間
const namespace = "ImageTypeToggleButtonGroup_view.test";

// MUI コンポーネントをモックし、渡された props を捕捉
vi.mock("@mui/material", async () => {
	const actual =
		await vi.importActual<typeof import("@mui/material")>("@mui/material");

	interface ToggleButtonGroupProps {
		children?: React.ReactNode;
		color?: string;
		exclusive?: boolean;
		size?: string;
		value?: string;
		onChange?: (event: unknown, value: string) => void;
	}

	const toggleButtonGroupHandle =
		defineComponentCapture<ToggleButtonGroupProps>("ToggleButtonGroup", {
			testId: "toggle-button-group-mock",
			renderLabel: (props) => props.children,
			namespace: "ImageTypeToggleButtonGroup_view.test",
		});
	registerToGlobalRegistry(toggleButtonGroupHandle);

	interface ToggleButtonProps {
		children?: React.ReactNode;
		value?: string;
		onChange?: (event: unknown, value: string) => void;
	}

	const toggleButtonHandle = defineComponentCapture<ToggleButtonProps>(
		"ToggleButton",
		{
			testId: "toggle-button-mock",
			renderLabel: (props) => (
				<button type="button" data-value={props.value}>
					{props.children}
				</button>
			),
			namespace: "ImageTypeToggleButtonGroup_view.test",
		},
	);
	registerToGlobalRegistry(toggleButtonHandle);

	return {
		...actual,
		ToggleButtonGroup: toggleButtonGroupHandle.comp,
		ToggleButton: toggleButtonHandle.comp,
	};
});

import { ImageTypeToggleButtonGroup } from "~/features/s-fov-image/components/ImageTypeToggleButtonGroup";

describe("ImageTypeToggleButtonGroup Render確認", () => {
	afterEach(() => {
		cleanup();
		vitest.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});

	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	const setShowSEM = vi.fn();

	test("描画確認 hasReferencesがfalseの場合は何も表示されない", () => {
		// Arrange: hasReferencesがfalseの状態でコンポーネントを準備
		const hasReferences = false;

		// Act: コンポーネントを描画
		render(
			<ImageTypeToggleButtonGroup
				hasReferences={hasReferences}
				showSEMType="target"
				setShowSEM={setShowSEM}
			/>,
		);

		// Assert: ToggleButtonGroupが描画されないことを検証
		const toggleButtonGroup = screen.queryByTestId("toggle-button-group-mock");
		expect(toggleButtonGroup).toBeNull();
	});

	test("描画確認 hasReferencesがtrueの場合はToggleButtonGroupが表示される", () => {
		// Arrange: hasReferencesがtrueの状態でコンポーネントを準備
		const hasReferences = true;

		// Act: コンポーネントを描画
		render(
			<ImageTypeToggleButtonGroup
				hasReferences={hasReferences}
				showSEMType="target"
				setShowSEM={setShowSEM}
			/>,
		);

		// Assert: ToggleButtonGroupが描画されることを検証
		const toggleButtonGroup = screen.getByTestId("toggle-button-group-mock");
		expect(toggleButtonGroup).toBeDefined();

		// Assert: ToggleButtonGroupに渡されるpropsを検証
		const groupHandle = getFromGlobalRegistry("ToggleButtonGroup", namespace);
		const capturedProps = groupHandle?.getCaptured() ?? [];
		expect(capturedProps).toHaveLength(1);
		expect(capturedProps[0]).toMatchObject({
			color: "primary",
			exclusive: true,
			size: "small",
			value: "target",
		});

		// Assert: 3つのToggleButtonが描画されることを検証
		const buttonHandles = getFromGlobalRegistry("ToggleButton", namespace);
		const capturedButtons = buttonHandles?.getCaptured() ?? [];
		expect(capturedButtons).toHaveLength(3);
		expect(capturedButtons[0]).toMatchObject({ value: "target" });
		expect(capturedButtons[1]).toMatchObject({ value: "ref1" });
		expect(capturedButtons[2]).toMatchObject({ value: "ref2" });

		// Assert: ボタンラベルが期待どおりであることを検証
		const toggleButtons = screen.getAllByTestId("toggle-button-mock");
		expect(toggleButtons).toHaveLength(3);
		expect(toggleButtons[0].textContent).toBe("Target");
		expect(toggleButtons[1].textContent).toBe("Reference 1");
		expect(toggleButtons[2].textContent).toBe("Reference 2");
	});

	test("操作確認 ToggleButtonのonChangeイベントにsetShowSem が指定されていること", () => {
		// Arrange: コンポーネントを描画
		render(
			<ImageTypeToggleButtonGroup
				hasReferences={true}
				showSEMType="target"
				setShowSEM={setShowSEM}
			/>,
		);

		// Capture: ToggleButtonGroup の props を取得して onChange を検証
		const group = getFromGlobalRegistry("ToggleButtonGroup", namespace);
		const groupCaptured = group?.getCaptured() ?? [];
		expect(groupCaptured).toHaveLength(1);

		const groupProps = groupCaptured[0] as unknown as {
			onChange?: (e: unknown, v: string) => void;
		};
		expect(typeof groupProps.onChange).toBe("function");

		// Assert: onChange を呼び出すと setShowSEM が呼ばれる
		groupProps.onChange?.({}, "target");
		expect(setShowSEM).toHaveBeenCalledWith("target");
		groupProps.onChange?.({}, "ref1");
		expect(setShowSEM).toHaveBeenCalledWith("ref1");
		groupProps.onChange?.({}, "ref2");
		expect(setShowSEM).toHaveBeenCalledWith("ref2");
	});
});
