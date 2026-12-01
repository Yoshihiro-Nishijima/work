import type {
	SliderProps,
	ToggleButtonProps,
	TypographyProps,
} from "@mui/material";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// MUIコンポーネントのモック
vi.mock("@mui/icons-material/Check", () => ({
	default: ({ sx }: { sx?: object }) =>
		require("react").createElement("span", {
			"data-testid": "CheckIcon",
			"data-sx": JSON.stringify(sx ?? null),
		}),
}));

const namespace = "ToggleSlider_view.test";

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const toggleButtonHandle = defineComponentCapture<ToggleButtonProps>(
		"ToggleButton",
		{
			testId: "toggle-button",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TOGGLEBUTTON";
			},
			namespace: "ToggleSlider_view.test",
		},
	);
	const typographyHandle = defineComponentCapture<TypographyProps>(
		"Typography",
		{
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TYPOGRAPHY";
			},
			namespace: "ToggleSlider_view.test",
		},
	);
	const sliderHandle = defineComponentCapture<SliderProps>("Slider", {
		testId: "slider",
		namespace: "ToggleSlider_view.test",
	});
	registerToGlobalRegistry(toggleButtonHandle);
	registerToGlobalRegistry(typographyHandle);
	registerToGlobalRegistry(sliderHandle);
	const ToggleButtonMock = (props: ToggleButtonProps): JSX.Element => {
		toggleButtonHandle.comp(props);
		return (
			<button
				data-testid="toggle-button"
				type="button"
				onClick={(event) =>
					props.onChange?.(
						event as unknown as React.MouseEvent<HTMLElement>,
						props.value as string,
					)
				}
			>
				{props.children}
			</button>
		);
	};
	const SliderMock = (props: SliderProps): JSX.Element => {
		sliderHandle.comp(props);
		return (
			<input
				data-testid="slider"
				type="range"
				disabled={props.disabled}
				min={props.min}
				max={props.max}
				step={props.step == null ? undefined : props.step}
				value={
					props.value == null
						? undefined
						: String(Array.isArray(props.value) ? props.value[0] : props.value)
				}
				onClick={(event) => {
					props.onClick?.(event as unknown as React.MouseEvent<HTMLElement>);
				}}
				onChange={(event) => {
					const e = new Event("change") as unknown as Event;
					props.onChange?.(
						e,
						Number((event.target as HTMLInputElement).value),
						0,
					);
				}}
			/>
		);
	};
	return {
		...actual,
		ToggleButton: ToggleButtonMock,
		Typography: typographyHandle.comp,
		Slider: SliderMock,
	};
});

import { ToggleSlider } from "~/components/elements/ToggleSlider";

const handleChangeToggle = vi.fn();
const handleChangeSlider = vi.fn();

const testIcon = <div data-testid="test-icon">TestIcon</div>;

const defaultProps = {
	title: "test",
	toggleIcon: testIcon,
	isSelected: true,
	isDisabled: false,
	toggleValue: "testValue",
	handleChangeToggleEvent: handleChangeToggle,
	defaultValue: 20,
	sliderValue: 20,
	handleChangeSliderEvent: handleChangeSlider,
};

describe("ToggleSlider", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("必須パラメータのみ指定した場合", () => {
		// Arrange
		// Act
		const { queryByTestId } = render(<ToggleSlider {...defaultProps} />);

		// Assert
		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			title: "test",
			selected: true,
			disabled: false,
			value: "testValue",
			color: "primary",
		});

		expect(queryByTestId("test-icon")).not.toBeNull();

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		const typographyProps = typographyCaptured[0] as Record<string, unknown>;
		expect(typographyProps).toMatchObject({
			children: "test",
		});

		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			size: "small",
			sx: {
				ml: 2,
				margin: "20px",
				width: 120,
			},
			disabled: false,
			defaultValue: 20,
			value: 20,
			valueLabelDisplay: "auto",
			min: 0,
			max: 100,
			step: 1,
		});
	});

	test("全パラメータ指定した場合", () => {
		// Act
		const { queryByTestId } = render(
			<ToggleSlider
				{...defaultProps}
				defaultValue={25}
				sliderValue={70}
				isInverted={true}
				minValue={10}
				maxValue={90}
				step={5}
				sliderWidth={200}
			/>,
		);

		// Assert
		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			title: "test",
			selected: true,
			disabled: false,
			value: "testValue",
			color: "primary",
		});

		expect(queryByTestId("test-icon")).not.toBeNull();

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		const typographyProps = typographyCaptured[0] as Record<string, unknown>;
		expect(typographyProps).toMatchObject({
			children: "test",
		});

		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			size: "small",
			sx: {
				ml: 2,
				margin: "20px",
				width: 200,
			},
			disabled: false,
			defaultValue: 75,
			value: 30,
			valueLabelDisplay: "auto",
			min: 10,
			max: 90,
			step: 5,
		});
	});

	test("isSelected=true かつ isDisabled=false の場合", () => {
		// Arrange
		// Act
		render(<ToggleSlider {...defaultProps} />);

		// Assert: CheckIcon は hidden でないことを検証
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon.getAttribute("data-sx")).toBe("null");

		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			selected: true,
			disabled: false,
		});

		// Assert: Slider は 活性 となることを検証
		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			disabled: false,
		});
	});

	test("isSelected=false かつ isDisabled=false の場合", () => {
		// Arrange
		// Act
		render(<ToggleSlider {...defaultProps} isSelected={false} />);

		// Assert: CheckIcon は hidden となることを検証
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon.getAttribute("data-sx")).toBe('{"visibility":"hidden"}');

		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			selected: false,
			disabled: false,
		});

		// Assert: Slider は 非活性 となることを検証
		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			disabled: true,
		});
	});

	test("isSelected=true かつ isDisabled=true の場合", () => {
		// Arrange
		// Act
		render(<ToggleSlider {...defaultProps} isDisabled={true} />);

		// Assert: CheckIcon は hidden でないことを検証
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon.getAttribute("data-sx")).toBe("null");

		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			selected: true,
			disabled: true,
		});

		// Assert: Slider は 非活性 となることを検証
		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			disabled: true,
		});
	});

	test("isSelected=false かつ isDisabled=true の場合", () => {
		// Arrange
		// Act
		render(
			<ToggleSlider {...defaultProps} isSelected={false} isDisabled={true} />,
		);

		// Assert: CheckIcon は hidden であることを検証
		const checkIcon = screen.getByTestId("CheckIcon");
		expect(checkIcon.getAttribute("data-sx")).toBe('{"visibility":"hidden"}');

		const toggleButton = getFromGlobalRegistry("ToggleButton", namespace);
		const toggleButtonCaptured = toggleButton?.getCaptured() ?? [];
		expect(toggleButtonCaptured).toHaveLength(1);
		const toggleButtonProps = toggleButtonCaptured[0] as Record<
			string,
			unknown
		>;
		expect(toggleButtonProps).toMatchObject({
			selected: false,
			disabled: true,
		});

		// Assert: Slider は 非活性 となることを検証
		const slider = getFromGlobalRegistry("Slider", namespace);
		const sliderCaptured = slider?.getCaptured() ?? [];
		expect(sliderCaptured).toHaveLength(1);
		const sliderProps = sliderCaptured[0] as Record<string, unknown>;
		expect(sliderProps).toMatchObject({
			disabled: true,
		});
	});

	test("トグルボタンをクリックすると onChange が呼ばれる", async () => {
		// Arrange
		const user = userEvent.setup();

		// Act
		render(<ToggleSlider {...defaultProps} />);

		const toggleButton = screen.getByTestId("toggle-button");
		await user.click(toggleButton);

		// Assert
		expect(handleChangeToggle).toHaveBeenCalledWith(
			expect.anything(),
			"testValue",
		);
	});

	test("スライダをクリックしてもトグルボタンの onChange は呼ばれない", async () => {
		// Arrange
		const user = userEvent.setup();

		// Act
		render(<ToggleSlider {...defaultProps} />);

		const slider = screen.getByTestId("slider");
		await user.click(slider);

		// Assert
		expect(handleChangeToggle).not.toHaveBeenCalled();
	});

	test("isInverted=false の状態でスライダの値を変更した場合", async () => {
		// Arrange
		// Act
		render(<ToggleSlider {...defaultProps} />);

		const slider = screen.getByTestId("slider") as HTMLInputElement;
		fireEvent.change(slider, { target: { value: "80" } });

		// Assert: スライダの値がそのまま渡されることを検証
		expect(handleChangeSlider).toHaveBeenCalledWith(expect.anything(), 80);
	});

	test("isInverted=true の状態でスライダの値を変更した場合", () => {
		// Arrange
		// Act
		render(<ToggleSlider {...defaultProps} isInverted={true} />);

		const slider = screen.getByTestId("slider") as HTMLInputElement;
		fireEvent.change(slider, { target: { value: "40" } });

		// Assert: スライダの値が反転して渡されることを検証
		expect(handleChangeSlider).toHaveBeenCalledWith(expect.anything(), 60);
	});
});
