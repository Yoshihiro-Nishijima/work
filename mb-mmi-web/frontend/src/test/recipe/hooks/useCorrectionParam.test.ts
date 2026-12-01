import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { useSetAtom } from "jotai/react";
import { afterAll, describe, expect, test, vi } from "vitest";
import {
	areaNosAtom,
	correctionSelector,
	editAreaNosAtom,
	updateAllCorrection,
	useCorrectionParam,
	useSetCorrectionParam,
} from "~/features/recipe/hooks";
import type { CorrectionParam } from "~/features/recipe/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";
const renderDisplay = () =>
	renderHook(
		() => {
			const { correctionMagX, correctionMagY, correctionRotation } =
				useCorrectionParam();
			const correctionParam = useAtomValue(correctionSelector).get(0);
			const {
				setCorrectionParam,
				setCorrectionMagX,
				setCorrectionMagY,
				setCorrectionRotation,
			} = useSetCorrectionParam();
			const setEditAreaNos = useSetAtom(editAreaNosAtom);
			const selectorMap = useAtomValue(correctionSelector);
			const setUpdateAllCorrection = useSetAtom(updateAllCorrection);
			return {
				correctionMagX,
				correctionMagY,
				correctionRotation,
				correctionParam,
				setCorrectionParam,
				setCorrectionMagX,
				setCorrectionMagY,
				setCorrectionRotation,
				setEditAreaNos,
				selectorMap,
				setUpdateAllCorrection,
			};
		},
		{
			wrapper,
		},
	);

const initCorrectionParam: CorrectionParam = {
	correctionMagX: 0,
	correctionMagY: 0,
	correctionRotation: 0,
	digitalABCC: {
		enabled: false,
		method: "Deep Curve Estimation",
		percentileThreshold: 0,
		downscalingFactor: 8,
		contrastGain: 1.5,
		brightnessBias: 0,
		shadows: 0,
		midtones: 128,
		highlights: 255,
	},
};
describe("CorrectionParam管理用カスタムフック 確認", () => {
	afterAll(() => {
		cleanup();
	});
	test("updateAllCorrectionの動作", async () => {
		// areaNosAtomをモック
		const areaNosAtomReadSpy = vi.spyOn(areaNosAtom, "read");
		areaNosAtomReadSpy.mockResolvedValue([0, 1]);

		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		const newParam: CorrectionParam = {
			correctionMagX: 99,
			correctionMagY: 88,
			correctionRotation: 77,
			digitalABCC: { ...initCorrectionParam.digitalABCC },
		};
		await act(async () => {
			result.current.setEditAreaNos([0, 1]);
			result.current.setCorrectionParam(newParam);
			await result.current.setUpdateAllCorrection();
		});
		await waitFor(() => {
			expect(result.current.selectorMap.get(0)?.correctionMagX).toBe(99);
			expect(result.current.selectorMap.get(1)?.correctionMagX).toBe(99);
		});
	});
	test("correctionMagXの初期値の確認", () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});
		expect(result.current.correctionMagX).toBe(0);
	});
	test("setCorrectionMagXの確認", async () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		const exceptCorrectionMagX = 1;

		result.current.setCorrectionMagX(exceptCorrectionMagX);
		await waitFor(() => {
			expect(result.current.correctionMagX).toBe(1);
		});
	});
	test("correctionMagYの初期値の確認", () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		expect(result.current.correctionMagY).toBe(0);
	});
	test("setCorrectionMagYの確認", async () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		const exceptCorrectionMagY = 2;
		result.current.setCorrectionMagY(exceptCorrectionMagY);
		await waitFor(() => {
			expect(result.current.correctionMagY).toBe(exceptCorrectionMagY);
		});
	});
	test("correctionRotationの初期値の確認", () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		expect(result.current.correctionRotation).toBe(0);
	});
	test("setCorrectionRotationの確認", async () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		const exceptCorrectionRotation = 3;
		result.current.setCorrectionRotation(exceptCorrectionRotation);
		await waitFor(() => {
			expect(result.current.correctionRotation).toBe(exceptCorrectionRotation);
		});
	});
	test("setCorrectionParamの確認", async () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setCorrectionParam(initCorrectionParam);
		});

		const exceptCorrectionParam: CorrectionParam = {
			correctionMagX: 10,
			correctionMagY: 20,
			correctionRotation: 30,
			digitalABCC: {
				enabled: false,
				method: "Deep Curve Estimation",
				percentileThreshold: 0,
				downscalingFactor: 8,
				contrastGain: 1.5,
				brightnessBias: 0,
				shadows: 0,
				midtones: 128,
				highlights: 255,
			},
		};
		result.current.setCorrectionParam(exceptCorrectionParam);
		await waitFor(() => {
			expect(result.current.correctionMagX).toEqual(
				exceptCorrectionParam.correctionMagX,
			);
			expect(result.current.correctionMagY).toEqual(
				exceptCorrectionParam.correctionMagY,
			);
			expect(result.current.correctionRotation).toEqual(
				exceptCorrectionParam.correctionRotation,
			);
		});
	});
});
