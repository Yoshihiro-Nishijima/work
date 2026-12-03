import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { Point } from "pixi.js";
import * as useSetSelectedChip from "~/features/misc/hooks/useMapSelectionStatus";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import * as recipeAPI from "~/features/recipe/api";
import { useSetTestRunState, useTestRunState } from "~/features/recipe/hooks";
import type { modeFov } from "~/features/recipe/types";

const useSetSelectedChipSpy = vi.spyOn(
	useSetSelectedChip,
	"useSetSelectedChip",
);
const setSelectedChip = vi.fn();

const postTestRunSpy = vi.spyOn(recipeAPI, "postTestRunInit");
const testRunId = "2";
const getFovInfoSpy = vi.spyOn(recipeAPI, "getFovInfo");
const sFov: modeFov = {
	imageNo: 0,
	mfovNo: 1,
	sfovNo: 2,
	areaNo: 3,
	chipX: 4,
	chipY: 5,
	sfovX: 100,
	sfovY: 200,
	seqNo: 1,
	pixelSize: 100,
	scanMode: "mode",
	frame: 0,
};
const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";
const mFovNo = 1;
const sFovNo = 2;

describe("useTestRunState", () => {
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	resultNameAtomSpy.mockReturnValue(resultName);

	test("初期値確認定(未初期化)", async () => {
		const { result } = renderHook(() => useTestRunState(), { wrapper });
		await waitFor(() => {
			expect(result.current.testRunId).toBe("");
			expect(result.current.sFov).toBeUndefined();
		});
	});

	test("useTestRunState,useSetTestRunState 初期化成功", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		postTestRunSpy.mockResolvedValue(testRunId);
		getFovInfoSpy.mockResolvedValue(sFov);
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(mFovNo, sFovNo);

			expect(postTestRunSpy).toBeCalledWith(
				resultName,
				mFovNo,
				sFovNo,
				new AbortController().signal,
			);
			expect(getFovInfoSpy).toBeCalledWith(
				{ resultName, mFovNo, sFovNo },
				new AbortController().signal,
			);
			expect(result.current.testRunId).toBe(testRunId);
			expect(result.current.sFov).toStrictEqual(sFov);
			expect(setSelectedChip).toBeCalledWith(new Point(sFov.chipX, sFov.chipY));
		});
	});

	test("useTestRunState,useSetTestRunState 初期化失敗(resultName不備)", async () => {
		resultNameAtomSpy.mockReturnValue("");
		postTestRunSpy.mockResolvedValue(testRunId);
		getFovInfoSpy.mockResolvedValue(sFov);
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(mFovNo, sFovNo);

			expect(postTestRunSpy).not.toBeCalled();
			expect(getFovInfoSpy).not.toBeCalled();
			expect(result.current.testRunId).toBe("");
			expect(result.current.sFov).toBeUndefined();
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("useTestRunState,useSetTestRunState 初期化失敗(mFovNo不備)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		postTestRunSpy.mockResolvedValue(testRunId);
		getFovInfoSpy.mockResolvedValue(sFov);
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(0, sFovNo);

			expect(postTestRunSpy).not.toBeCalled();
			expect(getFovInfoSpy).not.toBeCalled();
			expect(result.current.testRunId).toBe("");
			expect(result.current.sFov).toBeUndefined();
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("useTestRunState,useSetTestRunState 初期化失敗(sFovNo不備)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		postTestRunSpy.mockResolvedValue(testRunId);
		getFovInfoSpy.mockResolvedValue(sFov);
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(mFovNo, 0);

			expect(postTestRunSpy).not.toBeCalled();
			expect(getFovInfoSpy).not.toBeCalled();
			expect(result.current.testRunId).toBe("");
			expect(result.current.sFov).toBeUndefined();
			expect(setSelectedChip).not.toBeCalled();
		});
	});

	test("useTestRunState,useSetTestRunState 初期化失敗(postTestRunInitエラー)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		postTestRunSpy.mockRejectedValue(new Error("fail"));
		getFovInfoSpy.mockResolvedValue(sFov);
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(mFovNo, sFovNo);

			expect(postTestRunSpy).toBeCalledWith(
				resultName,
				mFovNo,
				sFovNo,
				new AbortController().signal,
			);
			expect(getFovInfoSpy).toBeCalledWith(
				{ resultName, mFovNo, sFovNo },
				new AbortController().signal,
			);
			expect(result.current.testRunId).toBe("");
			expect(result.current.sFov).toStrictEqual(sFov);
			expect(setSelectedChip).toBeCalledWith(new Point(sFov.chipX, sFov.chipY));
		});
	});

	test("useTestRunState,useSetTestRunState 初期化失敗(getFovInfoエラー)", async () => {
		resultNameAtomSpy.mockReturnValue(resultName);
		postTestRunSpy.mockResolvedValue(testRunId);
		getFovInfoSpy.mockRejectedValue(new Error("fail"));
		useSetSelectedChipSpy.mockReturnValue(setSelectedChip);

		const { result } = renderHook(
			() => {
				return { ...useTestRunState(), ...useSetTestRunState() };
			},
			{ wrapper },
		);

		await waitFor(() => {
			result.current.initTestRunState(mFovNo, sFovNo);

			expect(postTestRunSpy).toBeCalledWith(
				resultName,
				mFovNo,
				sFovNo,
				new AbortController().signal,
			);
			expect(getFovInfoSpy).toBeCalledWith(
				{ resultName, mFovNo, sFovNo },
				new AbortController().signal,
			);
			expect(result.current.testRunId).toBe(testRunId);
			expect(result.current.sFov).toBeUndefined();
			expect(setSelectedChip).not.toBeCalled();
		});
	});
});
