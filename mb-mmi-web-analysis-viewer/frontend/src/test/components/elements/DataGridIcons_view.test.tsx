import { yellow } from "@mui/material/colors";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import {
	booleanRenderer,
	deleteLockRenderer,
	deleteStatusRenderer,
	modelStatusRenderer,
	reExecutedRenderer,
	resultStatusRenderer,
} from "~/components/elements/DataGridIcons";

const expectYellowColor = (icon: HTMLElement) => {
	// color can be applied via attribute, inline style, class, or computed style depending on MUI/runtime
	const attrColor = icon.getAttribute("color");
	const styleAttr = icon.getAttribute("style") ?? "";
	const className = icon.getAttribute("class") ?? "";
	// convert hex to rgb string for comparison
	const hex = yellow[600];
	const hexToRgb = (h: string) => {
		const hexClean = h.replace("#", "");
		const r = Number.parseInt(hexClean.substring(0, 2), 16);
		const g = Number.parseInt(hexClean.substring(2, 4), 16);
		const b = Number.parseInt(hexClean.substring(4, 6), 16);
		return `rgb(${r}, ${g}, ${b})`;
	};
	const expectedRgb = hexToRgb(hex);
	const computed = getComputedStyle(icon as Element).color;
	const hasColorViaClass =
		/MuiSvgIcon-color.*|color-?error|colorError|colorYellow/i.test(className);
	const ok =
		attrColor === "warning" ||
		styleAttr.includes(hex) ||
		hasColorViaClass ||
		computed === expectedRgb;
	expect(ok).toBe(true);
};

const expectIconColor = (icon: HTMLElement, expected: "success" | "error") => {
	const attrColor = icon.getAttribute("color");
	const className = icon.getAttribute("class") ?? "";
	const regex =
		expected === "success"
			? /MuiSvgIcon-colorSuccess|colorSuccess|color-success/i
			: /MuiSvgIcon-colorError|colorError|color-error/i;
	expect(attrColor === expected || regex.test(className)).toBe(true);
};

describe("DataGridIcons", () => {
	describe("reExecutedRenderer Render確認", () => {
		afterEach(() => {
			cleanup();
		});

		test("reExecutedRenderer 描画確認 reExecute=0", () => {
			const { container } = render(reExecutedRenderer(0));
			// expect an empty fragment -> no children rendered
			expect(container.firstChild).toBeNull();
		});

		test("reExecutedRenderer 描画確認 reExecute=1", () => {
			render(reExecutedRenderer(1));
			expect(screen.queryByTestId("RefreshOutlinedIcon")).not.toBeNull();
		});

		test("reExecutedRenderer 描画確認 reExecute=undefined", () => {
			const { container } = render(reExecutedRenderer(undefined));
			// expect an empty fragment -> no children rendered
			expect(container.firstChild).toBeNull();
		});
	});

	describe("resultStatusRenderer Render確認", () => {
		afterEach(() => {
			cleanup();
		});
		test("resultStatusRenderer 描画確認 0:成功", () => {
			render(resultStatusRenderer(0));
			const icon = screen.queryByTestId("CheckCircleIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "success");
			}
		});
		test("resultStatusRenderer 描画確認 1:失敗", () => {
			render(resultStatusRenderer(1));
			const icon = screen.queryByTestId("IndeterminateCheckBoxIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "error");
			}
		});
		test("resultStatusRenderer 描画確認 2:問題発生", () => {
			render(resultStatusRenderer(2));
			const icon = screen.queryByTestId("ReportProblemIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectYellowColor(icon);
			}
		});
		test("resultStatusRenderer 描画確認 3:キャンセル", () => {
			render(resultStatusRenderer(3));
			const icon = screen.queryByTestId("CancelIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectYellowColor(icon);
			}
		});
		test("resultStatusRenderer 描画確認 status=undefined", () => {
			const { container } = render(resultStatusRenderer(undefined));
			// expect an empty fragment -> no children rendered
			expect(container.firstChild).toBeNull();
		});
	});

	describe("modelStatusRenderer Render確認", () => {
		afterEach(() => {
			cleanup();
		});
		test("modelStatusRenderer 描画確認 2:成功", () => {
			render(modelStatusRenderer(2));
			const icon = screen.queryByTestId("CheckCircleIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "success");
			}
		});
		test("modelStatusRenderer 描画確認 3:失敗", () => {
			render(modelStatusRenderer(3));
			const icon = screen.queryByTestId("IndeterminateCheckBoxIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "error");
			}
		});
		test("modelStatusRenderer 描画確認 4:キャンセル", () => {
			render(modelStatusRenderer(4));
			const icon = screen.queryByTestId("CancelIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectYellowColor(icon);
			}
		});
		test("modelStatusRenderer 描画確認 status=undefined", () => {
			const { container } = render(modelStatusRenderer(undefined));
			// expect an empty fragment -> no children rendered
			expect(container.firstChild).toBeNull();
		});
	});

	describe("deleteStatusRenderer Render確認", () => {
		afterEach(() => cleanup());

		test("deleteStatusRenderer 0:処理中 (SyncIcon)", () => {
			render(deleteStatusRenderer("Running"));
			// MUI Icon コンポーネントは export 名を testId に付与するため
			expect(screen.queryByTestId("SyncIcon")).not.toBeNull();
		});

		test("deleteStatusRenderer 1:待機 (ScheduleIcon)", () => {
			render(deleteStatusRenderer("Queued"));
			expect(screen.queryByTestId("ScheduleIcon")).not.toBeNull();
		});

		test("deleteStatusRenderer 2:エラー (SyncProblemIcon)", () => {
			render(deleteStatusRenderer("Failed"));
			const icon = screen.queryByTestId("SyncProblemIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "error");
			}
		});

		test("deleteStatusRenderer default: 予期しない値 (SyncProblemIcon)", () => {
			render(deleteStatusRenderer("XXX"));
			expect(screen.queryByTestId("SyncProblemIcon")).not.toBeNull();
		});
	});

	describe("deleteLockRenderer Render確認", () => {
		afterEach(() => cleanup());

		test("deleteLockRenderer 描画確認 0:未ロック", () => {
			const { container } = render(deleteLockRenderer(0));
			// 未ロックは何も描画しない
			expect(container.firstChild).toBeNull();
		});

		test("deleteLockRenderer 描画確認 1:ロック中", () => {
			render(deleteLockRenderer(1));
			expect(screen.queryByTestId("LockOutlinedIcon")).not.toBeNull();
		});
	});

	describe("booleanRenderer Render確認", () => {
		afterEach(() => cleanup());

		test("true: チェックアイコン(success)", () => {
			const { queryByTestId } = render(booleanRenderer(true));
			const icon = queryByTestId("CheckIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "success");
			}
		});

		test("false: クローズアイコン(error)", () => {
			const { queryByTestId } = render(booleanRenderer(false));
			const icon = queryByTestId("CloseIcon");
			expect(icon).not.toBeNull();
			if (icon) {
				expectIconColor(icon, "error");
			}
		});
	});
});
