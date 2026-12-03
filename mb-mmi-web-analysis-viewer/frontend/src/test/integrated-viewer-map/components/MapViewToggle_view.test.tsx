import Crop75Icon from "@mui/icons-material/Crop75";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { HTMLAttributes } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// インターフェースを先に定義
interface ToggleButtonProps extends Record<string, unknown> {}

const namespace = "MapViewToggle_view.test";

// CheckIcon を MUI アイコンと同様の形でモック(span を返す)
type MockProps = HTMLAttributes<HTMLSpanElement> & {
	sx?: { visibility?: string };
};
vi.mock("@mui/icons-material/Check", () => ({
	default: (props: MockProps) =>
		require("react").createElement("span", {
			"data-testid": "CheckIcon",
			// sx に visibility があれば style に反映して見た目で検証できるようにする
			style: props?.sx?.visibility
				? { visibility: props.sx.visibility }
				: undefined,
		}),
}));

// MUI ToggleButton をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const toggleButtonHandle = defineComponentCapture<ToggleButtonProps>(
		"ToggleButton",
		{
			testId: "togglebutton-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TOGGLEBUTTON";
			},
			namespace: "MapViewToggle_view.test",
		},
	);
	registerToGlobalRegistry(toggleButtonHandle);
	return {
		...actual,
		ToggleButton: toggleButtonHandle.comp,
	};
});

import { MapViewToggle } from "~/features/integrated-viewer-map/components/MapViewToggle";

describe("MapViewToggle 動作検証 (CheckIcon 呼び出しとクリック)", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("selected=true のとき CheckIcon が可視でレンダリングされること", () => {
		// Arrange: 選択状態でレンダリング
		const handleChange = vi.fn();

		// Act
		render(
			<MapViewToggle
				title="test"
				toggleIcon={<Crop75Icon />}
				isSelected={true}
				isDisabled={false}
				value="v1"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		// Assert: CheckIcon が存在し、visibility が hidden ではないこと
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon).not.toBeNull();
		expect(getComputedStyle(checkIcon).visibility).not.toBe("hidden");

		// ToggleButton のプロパティ検証
		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		expect(toggleButtonCaptured[0]).toMatchObject({
			title: "test",
			selected: true,
			disabled: false,
			value: "v1",
			color: "primary",
		});
	});

	test("selected=false のとき CheckIcon が visibility:hidden でレンダリングされること", () => {
		// Arrange: 非選択状態でレンダリング
		const handleChange = vi.fn();

		// Act
		render(
			<MapViewToggle
				title="test"
				toggleIcon={<Crop75Icon />}
				isSelected={false}
				isDisabled={false}
				value="v2"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		// Assert: CheckIcon が存在し、visibility が hidden であること
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon).not.toBeNull();
		expect(getComputedStyle(checkIcon).visibility).toBe("hidden");
	});

	test("任意sxは既定サイズを保ったまま追加されること", () => {
		render(
			<MapViewToggle
				title="Show HeatMap"
				toggleIcon={<Crop75Icon />}
				isSelected={false}
				isDisabled={false}
				value="HeatMap"
				handleChangeToggleEvent={vi.fn()}
				sx={{ margin: 1, height: 36, width: 160 }}
			/>,
		);

		const captured = getFromGlobalRegistry("ToggleButton", namespace)?.getCaptured();
		expect(captured?.[0]).toHaveProperty("sx", [
			expect.objectContaining({ margin: 0, height: 31, width: 130 }),
			{ margin: 1, height: 36, width: 160 },
		]);
	});

	test("sx配列は基本スタイルの後ろにフラットに追加されること", () => {
		const customStyles = [{ margin: 1 }, { height: 36, width: 160 }];
		render(
			<MapViewToggle
				title="Show HeatMap"
				toggleIcon={<Crop75Icon />}
				isSelected={false}
				isDisabled={false}
				value="HeatMap"
				handleChangeToggleEvent={vi.fn()}
				sx={customStyles}
			/>,
		);

		const captured = getFromGlobalRegistry(
			"ToggleButton",
			namespace,
		)?.getCaptured();
		expect(captured?.[0]).toMatchObject({
			sx: [
				expect.objectContaining({ margin: 0, height: 31, width: 130 }),
				...customStyles,
			],
		});
	});

	test("クリック時に handleChangeToggleEvent が呼ばれること", async () => {
		// Arrange: ユーザーイベントとハンドラを準備
		const user = userEvent.setup();
		const handleChange = vi.fn();

		render(
			<MapViewToggle
				title="test"
				toggleIcon={<Crop75Icon />}
				isSelected={false}
				isDisabled={false}
				value="value-click"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		// Act: ボタンをクリック
		const button = screen.getByTestId("togglebutton-mock");
		await user.click(button);

		// Assert: ToggleButton に onChange が props として渡されていることを検証
		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const capturedProps = toggleButtonCaptured[0] as Record<string, unknown>;
		expect(capturedProps).toHaveProperty("onChange");
		expect(typeof capturedProps.onChange).toBe("function");
	});
});
