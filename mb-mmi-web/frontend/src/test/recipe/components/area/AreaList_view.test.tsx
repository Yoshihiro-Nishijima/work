import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { AreaList } from "~/features/recipe/components/area";
import * as useAreaNos from "~/features/recipe/hooks/useAreaNos";
import * as useCopyAllParam from "~/features/recipe/hooks/useCopyAllParam";
import * as useRecipeModeParam from "~/features/recipe/hooks/useRecipeModeParam";
import type { RecipeBase } from "~/features/recipe/types";

global.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};

// 共通モック設定ヘルパー
const setup = (options: {
	areaNos: number[];
	selectedAreaNo?: number;
	copyAllResult?: { success: boolean };
	copyAllPromise?: Promise<{ success: boolean }>;
}) => {
	const {
		areaNos,
		selectedAreaNo = 0,
		copyAllResult = { success: true },
		copyAllPromise,
	} = options;
	const setSelectedAreaNo = vi.fn();
	const resetEditAreaNos = vi.fn();
	const setRecipeModeParam = vi.fn();
	const copyAllParams = vi
		.fn()
		.mockImplementation(() => copyAllPromise ?? Promise.resolve(copyAllResult));

	const useAreaNosSpy = vi
		.spyOn(useAreaNos, "useAreaNos")
		.mockReturnValue({ areaNos, loading: false });
	const useSelectedAreaNoSpy = vi
		.spyOn(useAreaNos, "useSelectedAreaNo")
		.mockReturnValue({ selectedAreaNo, setSelectedAreaNo });
	const modeBase: RecipeBase = {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	};
	const editAreaNos: number[] = [];
	const useRecipeModeParamSpy = vi
		.spyOn(useRecipeModeParam, "useRecipeModeParam")
		.mockReturnValue({
			modeBase,
			editAreaNos,
			resetEditAreaNos,
			setRecipeModeParam,
		});
	vi.spyOn(useCopyAllParam, "useCopyAllParam").mockReturnValue({
		copyAllParams,
	});

	return {
		setSelectedAreaNo,
		resetEditAreaNos,
		setRecipeModeParam,
		copyAllParams,
		copyAllResult,
		useAreaNosSpy,
		useSelectedAreaNoSpy,
		useRecipeModeParamSpy,
	};
};

const createDeferred = <T,>() => {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((resolver, rejecter) => {
		resolve = resolver;
		reject = rejecter;
	});
	return { promise, resolve, reject };
};

describe("AreaList確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("0件: リスト空 + 先頭選択なし", () => {
		// Arrange
		const { setSelectedAreaNo, useAreaNosSpy, useRecipeModeParamSpy } = setup({
			areaNos: [],
		});
		// Act
		render(<AreaList />);
		// Assert
		expect(screen.queryByText("1")).toBeNull();
		expect(setSelectedAreaNo).not.toHaveBeenCalled();
		expect(useAreaNosSpy).toHaveBeenCalledTimes(1);
		expect(useRecipeModeParamSpy).toHaveBeenCalled();
	});

	test("1件: 表示と初期選択", () => {
		// Arrange
		const { setSelectedAreaNo, useAreaNosSpy, useRecipeModeParamSpy } = setup({
			areaNos: [1],
		});
		// Act
		render(<AreaList />);
		// Assert
		expect(screen.queryByText("1")).not.toBeNull();
		expect(screen.queryByText("2")).toBeNull();
		expect(setSelectedAreaNo).toHaveBeenCalledWith(1);
		expect(useAreaNosSpy).toHaveBeenCalledTimes(1);
		expect(useRecipeModeParamSpy).toHaveBeenCalled();
	});
	test("2件: 両方表示", () => {
		// Arrange
		const { setSelectedAreaNo, useAreaNosSpy, useRecipeModeParamSpy } = setup({
			areaNos: [1, 2],
		});
		// Act
		render(<AreaList />);
		// Assert
		expect(screen.queryByText("1")).not.toBeNull();
		expect(screen.queryByText("2")).not.toBeNull();
		expect(setSelectedAreaNo).toHaveBeenCalledWith(1);
		expect(useAreaNosSpy).toHaveBeenCalledTimes(1);
		expect(useRecipeModeParamSpy).toHaveBeenCalled();
	});

	test("副作用: 初期リセットと先頭選択", () => {
		// Arrange
		const { resetEditAreaNos, setSelectedAreaNo } = setup({ areaNos: [1, 2] });
		// Act
		render(<AreaList />);
		// Assert
		expect(resetEditAreaNos).toHaveBeenCalledTimes(1);
		expect(setSelectedAreaNo).toHaveBeenCalledWith(1);
	});

	test("クリックで選択変更", async () => {
		// Arrange
		const { setSelectedAreaNo } = setup({ areaNos: [1, 2] });
		render(<AreaList />);
		const user = userEvent.setup();
		// Act
		await user.click(screen.getByText("2"));
		// Assert
		expect(setSelectedAreaNo).toHaveBeenNthCalledWith(2, 2);
	});

	test("右クリックでコンテキストメニュー表示", async () => {
		// Arrange
		setup({ areaNos: [1, 2], selectedAreaNo: 1 });
		const { getByText } = render(<AreaList />);
		const user = userEvent.setup();
		// Act
		await user.pointer({ keys: "[MouseRight>]", target: getByText("1") });
		// Assert
		expect(screen.queryByText("Apply All")).not.toBeNull();
	});

	test("Apply All成功でトースト表示", async () => {
		// Arrange
		setup({
			areaNos: [1],
			selectedAreaNo: 1,
			copyAllResult: { success: true },
		});
		const { getByText } = render(<AreaList />);
		const user = userEvent.setup();
		// Act
		await user.pointer({ keys: "[MouseRight>]", target: getByText("1") });
		await user.click(getByText("Apply All"));
		// Assert
		await waitFor(() => {
			expect(
				screen.queryByText("Successfully executed Apply All."),
			).not.toBeNull();
		});
	});

	test("Apply All完了後にトースト表示", async () => {
		// Arrange
		const deferred = createDeferred<{ success: boolean }>();
		setup({
			areaNos: [1],
			selectedAreaNo: 1,
			copyAllPromise: deferred.promise,
		});
		const { getByText } = render(<AreaList />);
		const user = userEvent.setup();
		// Act
		await user.pointer({ keys: "[MouseRight>]", target: getByText("1") });
		await user.click(getByText("Apply All"));
		// Assert
		expect(screen.queryByText("Successfully executed Apply All.")).toBeNull();
		deferred.resolve({ success: true });
		await waitFor(() => {
			expect(
				screen.queryByText("Successfully executed Apply All."),
			).not.toBeNull();
		});
	});

	test("Apply All失敗でも成功メッセージ (仕様確認)", async () => {
		// Arrange
		// 現在コンポーネントは成功/失敗を分岐せず SUCCESS_MESSAGE を常に表示する仕様
		setup({
			areaNos: [1],
			selectedAreaNo: 1,
			copyAllResult: { success: false },
		});
		const { getByText } = render(<AreaList />);
		const user = userEvent.setup();
		// Act
		await user.pointer({ keys: "[MouseRight>]", target: getByText("1") });
		await user.click(getByText("Apply All"));
		// Assert
		await waitFor(() => {
			expect(
				screen.queryByText("Successfully executed Apply All."),
			).not.toBeNull();
		});
	});
});
