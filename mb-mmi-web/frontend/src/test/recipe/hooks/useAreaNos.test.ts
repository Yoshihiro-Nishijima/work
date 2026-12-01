import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as getAreaNos from "~/features/recipe/api/getAreaNos";
import {
	selectedAreaNoAtom,
	useAreaNos,
	useSelectedAreaNo,
} from "~/features/recipe/hooks/useAreaNos";
import { jobNameAtom } from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
} from "~/features/recipe/types";

const initjobName = "testJob";
const areaNos = [1, 2, 3];
const getAreaNosSpy = vi.spyOn(getAreaNos, "getAreaNos");

const useRecipeCommonParamSpy = vi.spyOn(
	useRecipeCommonParam,
	"useRecipeCommonParams",
);

// jobNameAtomの読み取りをモック
const jobNameAtomReadSpy = vi.spyOn(jobNameAtom, "read");

const defaultRecipeCommonParams = {
	commonBase: {
		fileID: "",
		version: 1,
		revision: 1,
		comment: "",
	} satisfies RecipeBase,
	jobType: "Matching" as JobType,
	numDefects: 100,
	designType: "Imported" as DesignType,
	comment: "",
	jobName: "",
	enableDesignType: true,
	enableImported: true,
	modeTabIdxes: [],
	enableLayerID: true,
	enableCorrectionMag: true,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	outputDesignBasedDefectCoords: false,
	setOutputDesignBasedDefectCoords: vi.fn(),
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
};

describe("useAreaNos", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("初期値確認(Job名未指定)", async () => {
		// 準備
		getAreaNosSpy.mockResolvedValue(areaNos);
		useRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		jobNameAtomReadSpy.mockReturnValue("");
		// 実行
		const { result } = renderHook(() => useAreaNos(), {
			wrapper,
		});
		// 検証
		await waitFor(() => {
			expect(result.current.areaNos).toStrictEqual([]);
			expect(result.current.loading).toBe(false);
		});
		expect(getAreaNosSpy).not.toHaveBeenCalled();
	});

	test("非同期atom確認(Job名指定)", async () => {
		// 準備
		let resolveAreaNos: (value: number[]) => void = () => {};
		const areaNosPromise = new Promise<number[]>((resolve) => {
			resolveAreaNos = resolve;
		});
		getAreaNosSpy.mockReturnValue(areaNosPromise);
		useRecipeCommonParamSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			jobName: initjobName,
		});
		jobNameAtomReadSpy.mockReturnValue(initjobName);
		// 実行
		const { result } = renderHook(() => useAreaNos(), {
			wrapper,
		});
		// 検証
		await waitFor(() => {
			expect(result.current.loading).toBe(true);
		});
		resolveAreaNos(areaNos);
		await waitFor(() => {
			expect(result.current.areaNos).toStrictEqual(areaNos);
			expect(result.current.loading).toBe(false);
		});
	});

	test("非同期atom確認(Job名指定) getAreaNos実行時、エラー処理の確認", async () => {
		// 準備
		useRecipeCommonParamSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			jobName: initjobName,
		});
		jobNameAtomReadSpy.mockReturnValue(initjobName);
		getAreaNosSpy.mockRejectedValue(new Error("fail"));
		// 実行
		const { result } = renderHook(() => useAreaNos(), {
			wrapper,
		});
		// 検証
		await waitFor(() => {
			expect(result.current.areaNos).toStrictEqual([]);
			expect(result.current.loading).toBe(false);
		});
	});
});

const selectedAreaNoAtomGetSpy = vi.spyOn(selectedAreaNoAtom, "read");

const expectValue = 12;
const setMockNum = 0;

describe("useSelectedAreaNo", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	describe("selectedAreaNoの確認", () => {
		const { result } = renderHook(() => useSelectedAreaNo(), {
			wrapper,
		});
		test("初期値の確認", () => {
			// 準備
			// 実行
			// 検証
			expect(result.current.selectedAreaNo).toBe(0);
		});
		test("setSelectedAreaNoの確認", async () => {
			// 準備
			selectedAreaNoAtomGetSpy.mockReturnValue(setMockNum);
			const { result } = renderHook(() => useSelectedAreaNo(), {
				wrapper,
			});
			// 実行
			result.current.setSelectedAreaNo(expectValue);
			// 検証
			await waitFor(() => {
				expect(result.current.selectedAreaNo).toBe(expectValue);
			});
		});
		test("render後のsetSelectedAreaNoの確認", async () => {
			// 準備
			selectedAreaNoAtomGetSpy.mockReturnValue(setMockNum);
			const { result, rerender } = renderHook(() => useSelectedAreaNo(), {
				wrapper,
			});
			// 実行
			await waitFor(() => {
				expect(result.current.selectedAreaNo).toBe(setMockNum);
			});
			result.current.setSelectedAreaNo(expectValue);
			rerender();
			// 検証
			await waitFor(() => {
				expect(result.current.selectedAreaNo).toBe(expectValue);
			});
		});
	});
});
