import { cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { useJobManagerInfoTabIdx } from "~/features/job-manager-info/hooks/useJobManagerInfoTabIdx";
import * as useSelectedJobInfo from "~/features/job-manager-info/hooks/useSelectedJobInfo";
import * as useRecipeVisible from "~/features/misc/hooks/useRecipeVisible";
import * as useInitRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useTrainingParamVisible from "~/features/training-param-setting/hooks/useTrainingParamVisible";

describe("ジョブ管理情報用カスタムフック 確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	// ResultsJobName 選択時にパラメータを取得する処理はモック化(spy)
	const setRecipeCommonParam = vi.fn(() => () => {});
	const useInitRecipeCommonParamSpy = vi.spyOn(
		useInitRecipeCommonParam,
		"useInitRecipeCommonParam",
	);
	useInitRecipeCommonParamSpy.mockImplementation(() => {
		return setRecipeCommonParam;
	});

	const useRecipeVisibleSpy = vi.spyOn(useRecipeVisible, "useRecipeVisible");

	const setRecipeVisible = vi.fn();
	useRecipeVisibleSpy.mockReturnValue({
		recipeVisible: false,
		setRecipeVisible,
	});

	const useSelectedJobInfoSpy = vi.spyOn(
		useSelectedJobInfo,
		"useSelectedJobInfo",
	);

	const selectedJobInfo = {
		selectedToolDataJobName: "",
		setSelectedToolDataJobName: vi.fn(),
		selectedResultsJobName: "",
		setSelectedResultsJobName: vi.fn(),
		selectedDesignJobName: "",
		setSelectedDesignJobName: vi.fn(),
		selectedNodeJobName: "",
		setSelectedNodeJobName: vi.fn(),
	};

	const useTrainingParamVisibleSpy = vi.spyOn(
		useTrainingParamVisible,
		"useTrainingParamVisible",
	);

	const setTrainingParamVisible = vi.fn();
	useTrainingParamVisibleSpy.mockReturnValue({
		trainingParamVisible: false,
		setTrainingParamVisible,
	});

	// Resultsタブのインデクス
	const RESULTS_IDX = 1;
	// Modelタブのインデクス
	const MODEL_IDX = 2;
	test("タブ選択初期値にRecipeタブインデックス以外を設定した場合は Recipe非表示", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job",
		});
		const expectRecipeiVsible = false;
		const { result } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// Recipe非表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeiVsible);
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});

	test("タブ選択初期値にRecipeタブインデックスを設定してJob名指定時は Recipe表示", async () => {
		const expectRecipeVisible = true;
		// Job名指定
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job",
		});
		const { result } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// Recipe表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeVisible);
		// RecipeCCommonParamが呼ばれたか
		expect(setRecipeCommonParam).toHaveBeenCalled();
		expect(setRecipeCommonParam).toBeCalledWith("Job");
	});

	test("タブ選択初期値にRecipeタブインデックスを設定してJob名未指定時は Recipe非表示", async () => {
		const expectRecipeVisible = false;
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const { result } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// Recipe非表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeVisible);
		// RecipeCCommonParamが呼ばれたか
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});

	test("タブ選択初期値にModelタブインデックスを未選択の場合は TrainingDataSettingエリア非表示", async () => {
		const expectRecipeVisible = false;
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const { result } = renderHook(
			() => useJobManagerInfoTabIdx(MODEL_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// TrainingParamVisibleが呼ばれたか
		expect(setTrainingParamVisible).toBeCalledWith(expectRecipeVisible);
	});

	test("タブ選択初期値にModelタブインデックスを選択した場合は TrainingDataSettingエリア表示", async () => {
		const expectRecipeVisible = true;
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const { result } = renderHook(
			() => useJobManagerInfoTabIdx(MODEL_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// TrainingParamVisibleが呼ばれたか
		expect(setTrainingParamVisible).toBeCalledWith(expectRecipeVisible);
	});

	test("タブ選択後にRecipeタブインデックス以外を設定した場合は Recipe非表示", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job",
		});
		const expectRecipeiVsible = false;
		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// setTabIdx変更
		result.current.setTabIdx(RESULTS_IDX + 2);
		rerender();
		// Recipe非表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeiVsible);
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});

	test("タブ選択後にRecipeタブインデックスを設定してJob名指定時は Recipe表示", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job",
		});
		const expectRecipeiVsible = true;
		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// setTabIdx変更
		result.current.setTabIdx(RESULTS_IDX);
		rerender();
		// Recipe非表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeiVsible);
		expect(setRecipeCommonParam).toHaveBeenCalled();
	});

	test("タブ選択後にRecipeタブインデックスを設定してJob名未指定時は Recipe非表示", () => {
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const expectRecipeiVsible = false;
		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);
		// setTabIdx変更
		result.current.setTabIdx(RESULTS_IDX);
		rerender();
		// Recipe非表示
		expect(setRecipeVisible).toBeCalledWith(expectRecipeiVsible);
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});

	test("タブ選択後にModelタブインデックスを未選択の場合は TrainingDataSettingエリア非表示", async () => {
		const expectRecipeVisible = false;
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(MODEL_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);

		// setTabIdx変更
		result.current.setTabIdx(MODEL_IDX + 1);
		rerender();
		// TrainingParamVisibleが呼ばれたか
		expect(setTrainingParamVisible).toBeCalledWith(expectRecipeVisible);
	});

	test("タブ選択後にModelタブインデックスを選択した場合は TrainingDataSettingエリア表示", async () => {
		const expectRecipeVisible = true;
		useSelectedJobInfoSpy.mockReturnValue(selectedJobInfo);
		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(MODEL_IDX + 1, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);

		// setTabIdx変更
		result.current.setTabIdx(MODEL_IDX);
		rerender();
		// TrainingParamVisibleが呼ばれたか
		expect(setTrainingParamVisible).toBeCalledWith(expectRecipeVisible);
	});

	test("同じJob名で連続してRecipeタブを選択した場合、2回目以降はsetRecipeCommonParamが呼ばれない（重複フェッチ防止）", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job1",
		});

		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);

		// 初回レンダリング後、setRecipeCommonParamが呼ばれることを確認
		expect(setRecipeCommonParam).toHaveBeenCalledTimes(1);
		expect(setRecipeCommonParam).toHaveBeenCalledWith("Job1");

		// モックをクリア
		setRecipeCommonParam.mockClear();

		// 再レンダリング（Job名は変わらず）
		rerender();

		// 2回目は呼ばれない
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});

	test("異なるJob名に変更した場合、setRecipeCommonParamが再度呼ばれる", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job1",
		});

		const { rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);

		// 初回レンダリング後
		expect(setRecipeCommonParam).toHaveBeenCalledTimes(1);
		expect(setRecipeCommonParam).toHaveBeenCalledWith("Job1");

		// モックをクリア
		setRecipeCommonParam.mockClear();

		// Job名を変更
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job2",
		});

		rerender();

		// 新しいJob名でsetRecipeCommonParamが呼ばれる
		expect(setRecipeCommonParam).toHaveBeenCalledTimes(1);
		expect(setRecipeCommonParam).toHaveBeenCalledWith("Job2");
	});

	test("RecipeタブからRecipeタブ以外に切り替えた後、再度Recipeタブに戻った場合でも重複フェッチは防止される", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			...selectedJobInfo,
			selectedResultsJobName: "Job1",
		});

		const { result, rerender } = renderHook(
			() => useJobManagerInfoTabIdx(RESULTS_IDX, RESULTS_IDX, MODEL_IDX),
			{ wrapper },
		);

		// 初回: Recipeタブ選択、setRecipeCommonParamが呼ばれる
		expect(setRecipeCommonParam).toHaveBeenCalledTimes(1);
		expect(setRecipeCommonParam).toHaveBeenCalledWith("Job1");

		// モックをクリア
		setRecipeCommonParam.mockClear();

		// Recipeタブ以外に切り替え
		result.current.setTabIdx(RESULTS_IDX + 1);
		rerender();

		// setRecipeCommonParamは呼ばれない（recipeVisible = false）
		expect(setRecipeCommonParam).not.toHaveBeenCalled();

		// 再度Recipeタブに戻る（同じJob名）
		result.current.setTabIdx(RESULTS_IDX);
		rerender();

		// 同じJob名なのでsetRecipeCommonParamは呼ばれない（重複防止）
		expect(setRecipeCommonParam).not.toHaveBeenCalled();
	});
});
