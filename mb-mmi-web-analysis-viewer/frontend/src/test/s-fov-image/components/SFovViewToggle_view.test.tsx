import type { ToggleButtonProps } from "@mui/material";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SFovViewToggle } from "~/features/s-fov-image/components/SFovViewToggle";

// MUIコンポーネントのモック
vi.mock("@mui/icons-material/Check", () => ({
	default: ({ sx }: { sx?: object }) => (
		<div data-testid="check-icon" data-sx={JSON.stringify(sx || {})}>
			CheckIcon
		</div>
	),
}));

vi.mock("@mui/material", async () => {
	const actual =
		await vi.importActual<typeof import("@mui/material")>("@mui/material");
	return {
		...actual,
		ToggleButton: ({
			title,
			selected,
			disabled,
			value,
			onChange,
			color,
			sx,
			children,
		}: ToggleButtonProps) => (
			<button
				data-testid="toggle-button"
				title={title}
				data-selected={selected}
				disabled={disabled}
				data-value={value}
				data-color={color}
				data-sx={JSON.stringify(sx || {})}
				onClick={(e) =>
					onChange?.(e as React.MouseEvent<HTMLElement>, value as string)
				}
				type="button"
			>
				{children}
			</button>
		),
		Stack: ({
			direction,
			sx,
			children,
		}: { direction?: string; sx?: object; children: React.ReactNode }) => (
			<div
				data-testid="stack"
				data-direction={direction}
				data-sx={JSON.stringify(sx || {})}
			>
				{children}
			</div>
		),
		Typography: ({
			sx,
			children,
		}: { sx?: object; children: React.ReactNode }) => (
			<span data-testid="typography" data-sx={JSON.stringify(sx || {})}>
				{children}
			</span>
		),
	};
});

describe("SFovViewToggle ボタン プロパティ確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("isSelected=false isDisabled=false のとき、MUI コンポーネントに正しいプロパティが渡される", () => {
		const handleChange = vi.fn();
		const testIcon = <div data-testid="test-icon">TestIcon</div>;
		render(
			<SFovViewToggle
				title="表示切替"
				toggleIcon={testIcon}
				isSelected={false}
				isDisabled={false}
				value="testValue"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		const toggleButton = screen.getByTestId(
			"toggle-button",
		) as HTMLButtonElement;
		const typography = screen.getByTestId("typography");
		const testIconElement = screen.getByTestId("test-icon");

		// ToggleButton の基本 props
		expect(toggleButton.getAttribute("title")).toBe("表示切替");
		expect(toggleButton.getAttribute("data-selected")).toBe(String(false));
		expect(toggleButton.getAttribute("data-value")).toBe("testValue");
		expect(toggleButton.getAttribute("data-color")).toBe("primary");
		expect(toggleButton.disabled).toBe(false);

		// CheckIcon 表示スタイル（selected に応じて visibility が変わる想定）
		const checkIcons = screen.getAllByTestId("check-icon");
		expect(checkIcons).toHaveLength(1);
		const sx = JSON.parse(checkIcons[0].getAttribute("data-sx") || "{}");
		expect(sx.visibility).toBe("hidden");

		// タイトルとアイコン、レイアウト props
		expect(typography.textContent).toBe("表示切替");
		expect(testIconElement).toBeDefined();
		const stack = screen.getByTestId("stack");
		expect(stack.getAttribute("data-direction")).toBe("row");
		const stackSx = JSON.parse(stack.getAttribute("data-sx") || "{}");
		expect(stackSx.alignItems).toBe("center");
		const typographySx = JSON.parse(typography.getAttribute("data-sx") || "{}");
		expect(typographySx.textTransform).toBe("none");
	});

	test("isSelected=true isDisabled=false のとき、MUI コンポーネントに正しいプロパティが渡される", () => {
		const handleChange = vi.fn();
		const testIcon = <div data-testid="test-icon">TestIcon</div>;
		render(
			<SFovViewToggle
				title="表示切替"
				toggleIcon={testIcon}
				isSelected={true}
				isDisabled={false}
				value="testValue"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		const toggleButton = screen.getByTestId(
			"toggle-button",
		) as HTMLButtonElement;
		const typography = screen.getByTestId("typography");
		const testIconElement = screen.getByTestId("test-icon");

		// ToggleButton の基本 props
		expect(toggleButton.getAttribute("title")).toBe("表示切替");
		expect(toggleButton.getAttribute("data-selected")).toBe(String(true));
		expect(toggleButton.getAttribute("data-value")).toBe("testValue");
		expect(toggleButton.getAttribute("data-color")).toBe("primary");
		expect(toggleButton.disabled).toBe(false);

		// CheckIcon 表示スタイル（selected に応じて visibility が変わる想定）
		const checkIcons = screen.getAllByTestId("check-icon");
		expect(checkIcons).toHaveLength(1);
		const sx = JSON.parse(checkIcons[0].getAttribute("data-sx") || "{}");
		expect(sx.visibility === undefined || sx.visibility !== "hidden").toBe(
			true,
		);

		// タイトルとアイコン、レイアウト props
		expect(typography.textContent).toBe("表示切替");
		expect(testIconElement).toBeDefined();
		const stack = screen.getByTestId("stack");
		expect(stack.getAttribute("data-direction")).toBe("row");
		const stackSx = JSON.parse(stack.getAttribute("data-sx") || "{}");
		expect(stackSx.alignItems).toBe("center");
		const typographySx = JSON.parse(typography.getAttribute("data-sx") || "{}");
		expect(typographySx.textTransform).toBe("none");
	});

	test("isSelected=false isDisabled=true のとき、MUI コンポーネントに正しいプロパティが渡される", () => {
		const handleChange = vi.fn();
		const testIcon = <div data-testid="test-icon">TestIcon</div>;
		render(
			<SFovViewToggle
				title="表示切替"
				toggleIcon={testIcon}
				isSelected={false}
				isDisabled={true}
				value="testValue"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		const toggleButton = screen.getByTestId(
			"toggle-button",
		) as HTMLButtonElement;
		const typography = screen.getByTestId("typography");
		const testIconElement = screen.getByTestId("test-icon");

		// ToggleButton の基本 props
		expect(toggleButton.getAttribute("title")).toBe("表示切替");
		expect(toggleButton.getAttribute("data-selected")).toBe(String(false));
		expect(toggleButton.getAttribute("data-value")).toBe("testValue");
		expect(toggleButton.getAttribute("data-color")).toBe("primary");
		expect(toggleButton.disabled).toBe(true);

		// CheckIcon 表示スタイル（selected に応じて visibility が変わる想定）
		const checkIcons = screen.getAllByTestId("check-icon");
		expect(checkIcons).toHaveLength(1);
		const sx = JSON.parse(checkIcons[0].getAttribute("data-sx") || "{}");
		expect(sx.visibility).toBe("hidden");

		// タイトルとアイコン、レイアウト props
		expect(typography.textContent).toBe("表示切替");
		expect(testIconElement).toBeDefined();
		const stack = screen.getByTestId("stack");
		expect(stack.getAttribute("data-direction")).toBe("row");
		const stackSx = JSON.parse(stack.getAttribute("data-sx") || "{}");
		expect(stackSx.alignItems).toBe("center");
		const typographySx = JSON.parse(typography.getAttribute("data-sx") || "{}");
		expect(typographySx.textTransform).toBe("none");
	});

	test("isSelected=true isDisabled=true のとき、MUI コンポーネントに正しいプロパティが渡される", () => {
		const handleChange = vi.fn();
		const testIcon = <div data-testid="test-icon">TestIcon</div>;
		render(
			<SFovViewToggle
				title="表示切替"
				toggleIcon={testIcon}
				isSelected={true}
				isDisabled={true}
				value="testValue"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		const toggleButton = screen.getByTestId(
			"toggle-button",
		) as HTMLButtonElement;
		const typography = screen.getByTestId("typography");
		const testIconElement = screen.getByTestId("test-icon");

		// ToggleButton の基本 props
		expect(toggleButton.getAttribute("title")).toBe("表示切替");
		expect(toggleButton.getAttribute("data-selected")).toBe(String(true));
		expect(toggleButton.getAttribute("data-value")).toBe("testValue");
		expect(toggleButton.getAttribute("data-color")).toBe("primary");
		expect(toggleButton.disabled).toBe(true);

		// CheckIcon 表示スタイル（selected に応じて visibility が変わる想定）
		const checkIcons = screen.getAllByTestId("check-icon");
		expect(checkIcons).toHaveLength(1);
		const sx = JSON.parse(checkIcons[0].getAttribute("data-sx") || "{}");
		expect(sx.visibility === undefined || sx.visibility !== "hidden").toBe(
			true,
		);

		// タイトルとアイコン、レイアウト props
		expect(typography.textContent).toBe("表示切替");
		expect(testIconElement).toBeDefined();
		const stack = screen.getByTestId("stack");
		expect(stack.getAttribute("data-direction")).toBe("row");
		const stackSx = JSON.parse(stack.getAttribute("data-sx") || "{}");
		expect(stackSx.alignItems).toBe("center");
		const typographySx = JSON.parse(typography.getAttribute("data-sx") || "{}");
		expect(typographySx.textTransform).toBe("none");
	});

	test("トグルボタンをクリックすると handleChangeToggleEvent が呼ばれる", async () => {
		const handleChange = vi.fn();
		const testIcon = <div data-testid="test-icon">TestIcon</div>;
		render(
			<SFovViewToggle
				title="表示切替"
				toggleIcon={testIcon}
				isSelected={false}
				isDisabled={false}
				value="testValue"
				handleChangeToggleEvent={handleChange}
			/>,
		);

		const user = userEvent.setup();
		const toggleButton = screen.getByTestId(
			"toggle-button",
		) as HTMLButtonElement;
		await user.click(toggleButton);

		// 呼び出し回数と引数検証
		expect(handleChange).toHaveBeenCalledTimes(1);
		const call = handleChange.mock.calls[0];
		// 第二引数に value が渡されることを検証
		expect(call[1]).toBe("testValue");
	});
});
