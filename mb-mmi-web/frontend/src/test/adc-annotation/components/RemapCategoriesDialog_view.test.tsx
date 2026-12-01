import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RemapCategoriesDialog } from "~/features/adc-annotation/components/RemapCategoriesDialog";
import * as useRemapCategoriesModule from "~/features/adc-annotation/hooks/useRemapCategories";
import type { PutCategoryMappingParam } from "~/features/adc-annotation/types";

const useRemapCategoriesSpy = vi.spyOn(
	useRemapCategoriesModule,
	"useRemapCategories",
);

// Select コンポーネントを簡易モック (オプション変更をトリガーできるように)
vi.mock("~/components/elements", () => ({
	Select: (props: {
		label: string;
		item: string;
		setItem: (v: string) => void;
		selectOptions: string[];
	}) => {
		const { label, item, setItem, selectOptions } = props;
		return (
			<div>
				<span>{label}</span>
				<select
					aria-label={label}
					value={item}
					onChange={(e) => setItem(e.target.value)}
					data-testid={`select-${label}`}
				>
					{selectOptions.map((opt) => (
						<option key={opt} value={opt}>
							{opt}
						</option>
					))}
				</select>
			</div>
		);
	},
}));

// Toast をモック (表示検証は message のテキストで十分)
vi.mock("~/components/elements/Toast", () => ({
	Toast: (props: { message: string; severity: string }) => {
		const { message, severity } = props;
		if (!message) return null;
		return (
			<div data-testid="toast" data-severity={severity}>
				{message}
			</div>
		);
	},
}));

// 可変モック状態
let __isRunning = false;
let __isRemapped: boolean | undefined = undefined;
let __message: string | undefined = undefined;
let __lastRemapArgs: PutCategoryMappingParam[] = [];

const remapFn = vi.fn(async (updates: PutCategoryMappingParam[]) => {
	__lastRemapArgs = updates;
	// ここでは即座に成功として扱い、isRemapped/message を外部で更新して再レンダー
});
const resetFn = vi.fn(() => {
	__isRunning = false;
	__isRemapped = undefined;
	__message = undefined;
	__lastRemapArgs = [];
});

function applyHookMock() {
	useRemapCategoriesSpy.mockReturnValue({
		isRunning: __isRunning,
		isRemapped: __isRemapped,
		message: __message,
		remap: remapFn,
		reset: resetFn,
	});
}

describe("RemapCategoriesDialog", () => {
	beforeEach(() => {
		cleanup();
		vi.clearAllMocks();
		__isRunning = false;
		__isRemapped = undefined;
		__message = undefined;
		__lastRemapArgs = [];
	});

	test("初期表示: APPLY REMAP ボタンは同意未チェックで disabled", () => {
		applyHookMock();
		render(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);
		const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
		expect(checkbox.disabled).toBe(true);
		const applyBtn = screen.getByRole("button", { name: /APPLY REMAP/i });
		expect((applyBtn as HTMLButtonElement).disabled).toBe(true);
	});

	test("同意チェック後に APPLY REMAP 有効化 & remap 呼び出し", () => {
		applyHookMock();
		render(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);
		// from=1 -> to=2 に変更 (初期は同値なので変更判定のために差分が必要)
		const selectFrom1 = screen.getByLabelText("From: 1");
		fireEvent.change(selectFrom1, { target: { value: "2" } });

		// 同意チェック
		const checkbox = screen.getByRole("checkbox");
		fireEvent.click(checkbox);

		// APPLY REMAPボタン クリック
		const applyBtn = screen.getByRole("button", { name: /APPLY REMAP/i });
		expect((applyBtn as HTMLButtonElement).disabled).toBe(false);
		fireEvent.click(applyBtn);
		expect(remapFn).toHaveBeenCalledTimes(1);
		// 差分のみ送る: 1 -> 2 のみ
		expect(__lastRemapArgs).toEqual([{ fromCategory: 1, toCategory: 2 }]);
	});

	test("差分がない場合 remap 呼ばれない", () => {
		applyHookMock();
		render(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);
		// 同意チェック
		const checkbox = screen.getByRole("checkbox");
		expect((checkbox as HTMLInputElement).disabled).toBe(true);
		// APPLY REMAPボタン クリック
		const applyBtn = screen.getByRole("button", { name: /APPLY REMAP/i });
		expect((applyBtn as HTMLButtonElement).disabled).toBe(true);
		// remapが呼ばれないこと
		expect(remapFn).not.toHaveBeenCalled();
	});

	test("差分を戻すと警告とAPPLYが非活性になる", () => {
		applyHookMock();
		render(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);

		const selectFrom1 = screen.getByLabelText("From: 1");
		fireEvent.change(selectFrom1, { target: { value: "2" } });

		const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
		expect(checkbox.disabled).toBe(false);
		fireEvent.click(checkbox);
		expect(checkbox.checked).toBe(true);

		fireEvent.change(selectFrom1, { target: { value: "1" } });

		expect(checkbox.disabled).toBe(true);
		expect(checkbox.checked).toBe(false);
		const applyBtn = screen.getByRole("button", { name: /APPLY REMAP/i });
		expect((applyBtn as HTMLButtonElement).disabled).toBe(true);
	});

	test("成功後: isRemapped=true でトースト表示", () => {
		const onClose = vi.fn();
		applyHookMock();
		const { rerender } = render(
			<RemapCategoriesDialog open={true} onClose={onClose} />,
		);
		const selectFrom1 = screen.getByLabelText("From: 1");
		fireEvent.change(selectFrom1, { target: { value: "2" } });
		const checkbox = screen.getByRole("checkbox");
		fireEvent.click(checkbox);
		fireEvent.click(screen.getByRole("button", { name: /APPLY REMAP/i }));

		// 成功状態へ遷移
		__isRemapped = true;
		__message = "Remap completed. Updated 10 rows.";
		applyHookMock();
		rerender(<RemapCategoriesDialog open={true} onClose={onClose} />);

		// 成功時は checkbox が未チェック(同意がクリア) になっている
		const checkboxAfter = screen.getByRole("checkbox") as HTMLInputElement;
		expect(checkboxAfter.checked).toBe(false);

		// Select が初期化されていること (From: 1 は初期値 "1" に戻る)
		const selectFrom1After = screen.getByLabelText(
			"From: 1",
		) as HTMLSelectElement;
		expect(selectFrom1After.value).toBe("1");

		// トースト表示
		expect(screen.getByTestId("toast").textContent).toBe(
			"Remap completed. Updated 10 rows.",
		);
	});

	test("失敗後: isRemapped=false でエラートースト表示", () => {
		applyHookMock();
		const { rerender } = render(
			<RemapCategoriesDialog open={true} onClose={vi.fn()} />,
		);
		const selectFrom1 = screen.getByLabelText("From: 1");
		fireEvent.change(selectFrom1, { target: { value: "2" } });
		const checkbox = screen.getByRole("checkbox");
		fireEvent.click(checkbox);
		fireEvent.click(screen.getByRole("button", { name: /APPLY REMAP/i }));

		__isRemapped = false;
		__message = "Remap failed";
		applyHookMock();
		rerender(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);

		const toast = screen.getByTestId("toast");
		expect(toast.textContent).toBe("Remap failed");
		expect(toast.getAttribute("data-severity")).toBe("error");
	});

	test("isRunning 中は CLOSE ボタン disabled", () => {
		__isRunning = true;
		applyHookMock();
		render(<RemapCategoriesDialog open={true} onClose={vi.fn()} />);
		expect(
			(screen.getByRole("button", { name: /CLOSE/i }) as HTMLButtonElement)
				.disabled,
		).toBe(true);
	});
});
