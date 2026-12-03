import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { useSetAtom } from "jotai/react";
import { afterAll, describe, expect, test, vi } from "vitest";

import {
	areaNosAtom,
	editAreaNosAtom,
	inspectionSelector,
	updateAllInspection,
	useInspectionParam,
	useSetInspectionParam,
} from "~/features/recipe/hooks";
import type { InspectionParam, RangeValue } from "~/features/recipe/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const initInspectionParam: InspectionParam = {
	preprocessing: {
		brightnessContrastCorrection: false,
		clipLimit: 2,
		blockSize: 256,
		blur: false,
		sigmaColor: 8,
		sigmaSpace: 1,
		zoom: false,
		zoomRatio: 1.0,
	},
	detection: {
		model: "",
		threshold: 0,
		toleranceDistance: 0,
		positiveGain: 0,
		negativeGain: 0,
		searchArea: 0,
		matchingDownscaleFactor: 3,
		algorithmVersion: 1,
	},
	defectGroup: {
		grouping: false,
		distance: undefined,
	},
	clipping: {
		fov: 0,
	},
	defectFeatureExtraction: {
		featureAngles: [0.0, 45.0, 90.0, 135.0],
	},
	defectFilters: [
		{
			abnormality: 0,
			width: { min: 0, max: 0 },
			height: { min: 0, max: 0 },
			grayscale: { min: 0, max: 0 },
			grayscaleDiff: { min: 0, max: 0 },
			layer: [],
			layerCoverage: 0,
			layerOverlap: 1,
		},
	],
};
const renderDisplay = () =>
	renderHook(
		() => {
			const {
				brightnessContrastCorrection,
				clipLimit,
				blockSize,
				blur,
				sigmaColor,
				sigmaSpace,
				zoom,
				zoomRatio,
				model,
				threshold,
				toleranceDistance,
				grouping,
				distance,
				positiveGain,
				negativeGain,
				searchArea,
				matchingDownscaleFactor,
				algolithmVersion,
				layerEnabled,
				layerCoverage,
				layerOverlap,
				defectFilter,
				abnormality,
				width,
				height,
				grayscale,
				grayscaleDiff,
				clippingFov,
				featureAngles,
				layerFilter,
				segSensitivity,
			} = useInspectionParam();
			const inspectionParam = useAtomValue(inspectionSelector).get(0);
			const {
				setInspectionParam,
				setBrightnessContrastCorrection,
				setClipLimit,
				setBlockSize,
				setBlur,
				setSigmaColor,
				setSigmaSpace,
				setZoom,
				setZoomRatio,
				setModel,
				setThreshold,
				setToleranceDistance,
				setPositiveGain,
				setNegativeGain,
				setSearchArea,
				setMatchingDownscaleFactor,
				setAlgolithmVersion,
				setGrouping,
				setDistance,
				setAbnormality,
				setWidth,
				setHeight,
				setGrayscale,
				setGrayscaleDiff,
				setClippingFov,
				setLayerFilter,
				setLayerEnabled,
				setLayerCoverage,
				setLayerOverlap,
				setSegSensitivity,
				setFeatureAngles,
			} = useSetInspectionParam();

			const setEditAreaNos = useSetAtom(editAreaNosAtom);
			const selectorMap = useAtomValue(inspectionSelector);
			const setUpdateAllInspection = useSetAtom(updateAllInspection);
			return {
				brightnessContrastCorrection,
				clipLimit,
				blockSize,
				blur,
				sigmaColor,
				sigmaSpace,
				zoom,
				zoomRatio,
				model,
				layerFilter,
				threshold,
				toleranceDistance,
				positiveGain,
				negativeGain,
				searchArea,
				matchingDownscaleFactor,
				algolithmVersion,
				grouping,
				distance,
				abnormality,
				width,
				height,
				grayscale,
				grayscaleDiff,
				clippingFov,
				defectFilter,
				segSensitivity,
				featureAngles,
				layerEnabled,
				layerCoverage,
				layerOverlap,
				inspectionParam,
				setModel,
				setBrightnessContrastCorrection,
				setClipLimit,
				setBlockSize,
				setBlur,
				setSigmaColor,
				setSigmaSpace,
				setZoom,
				setZoomRatio,
				setLayerFilter,
				setThreshold,
				setToleranceDistance,
				setPositiveGain,
				setNegativeGain,
				setSearchArea,
				setMatchingDownscaleFactor,
				setAlgolithmVersion,
				setGrouping,
				setDistance,
				setAbnormality,
				setWidth,
				setHeight,
				setGrayscale,
				setGrayscaleDiff,
				setClippingFov,
				setInspectionParam,
				setEditAreaNos,
				setSegSensitivity,
				setFeatureAngles,
				setLayerEnabled,
				setLayerCoverage,
				setLayerOverlap,
				selectorMap,
				setUpdateAllInspection,
			};
		},
		{ wrapper },
	);
describe("Inspectionパラメータ管理用カスタムフック 確認", () => {
	afterAll(() => {
		cleanup();
	});
	test("copyAllParamsの動作(inspectionAtomFamilyの更新)", async () => {
		// areaNosAtomをモック
		const areaNosAtomReadSpy = vi.spyOn(areaNosAtom, "read");
		areaNosAtomReadSpy.mockResolvedValue([0, 1]);

		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setInspectionParam(initInspectionParam);
		});

		const newParam: InspectionParam = {
			...initInspectionParam,
			detection: { ...initInspectionParam.detection, model: "allModel" },
		};
		await act(async () => {
			result.current.setEditAreaNos([0, 1]);
			result.current.setInspectionParam(newParam);
			await result.current.setUpdateAllInspection();
		});
		await waitFor(() => {
			expect(result.current.selectorMap.get(0)?.detection.model).toBe(
				"allModel",
			);
			expect(result.current.selectorMap.get(1)?.detection.model).toBe(
				"allModel",
			);
		});
	});
	describe("inspectionParamの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			await waitFor(() => {
				expect(result.current.inspectionParam).toBe(initInspectionParam);
			});
		});
	});

	describe("modelの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.model).toBe(initInspectionParam.detection.model);
			const expectModelNewValue = "testModel";
			// set
			result.current.setModel(expectModelNewValue);
			await waitFor(() => {
				expect(result.current.model).toBe(expectModelNewValue);
			});
		});
	});

	describe("layerFilterの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.layerFilter).toEqual(
				initInspectionParam.defectFilters[0].layer.map((l) => l.toString()) ??
					[],
			);
			const expectLayerFilter = ["1", "2"];
			// set
			result.current.setLayerFilter(expectLayerFilter);
			await waitFor(() => {
				expect(result.current.layerFilter).toStrictEqual(expectLayerFilter);
			});
		});
	});

	describe("layerEnabledの 確認", () => {
		test("setの確認", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// Act
			const expectlayerEnabled = true;
			result.current.setLayerEnabled(expectlayerEnabled);

			// Assert
			await waitFor(() => {
				expect(result.current.layerEnabled).toBe(expectlayerEnabled);
			});
		});
	});

	describe("coverageの 確認", () => {
		test("setの確認", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 実行
			const expectCoverage = 25;
			result.current.setLayerCoverage(expectCoverage);

			// Assert
			await waitFor(() => {
				expect(result.current.layerCoverage).toBe(expectCoverage);
			});
		});
	});

	describe("overlapの 確認", () => {
		test("setの確認", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 実行
			const expectOverlap = 12;
			result.current.setLayerOverlap(expectOverlap);

			// Assert
			await waitFor(() => {
				expect(result.current.layerOverlap).toBe(expectOverlap);
			});
		});
	});
	describe("thresholdの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.threshold).toBe(
				initInspectionParam.detection.threshold,
			);
			const expectThreshold = 1;
			// set
			result.current.setThreshold(expectThreshold);
			await waitFor(() => {
				expect(result.current.threshold).toBe(expectThreshold);
			});
		});
	});

	describe("toleranceDistanceの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.toleranceDistance).toBe(
				initInspectionParam.detection.toleranceDistance,
			);
			const expectToleranceDistance = 2;
			// set
			result.current.setToleranceDistance(expectToleranceDistance);
			await waitFor(() => {
				expect(result.current.toleranceDistance).toBe(expectToleranceDistance);
			});
		});
	});

	describe("matchingDownscaleFactorの 確認", () => {
		test("setの確認", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 実行
			const expectMatchingDownscaleFactor = 5;
			result.current.setMatchingDownscaleFactor(expectMatchingDownscaleFactor);

			// Assert
			await waitFor(() => {
				expect(result.current.matchingDownscaleFactor).toBe(
					expectMatchingDownscaleFactor,
				);
			});
		});
	});

	describe("algolithmVersionの 確認", () => {
		test("setの確認", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 実行
			const expectAlgolithmVersion = 0;
			result.current.setAlgolithmVersion(expectAlgolithmVersion);

			// Assert
			await waitFor(() => {
				expect(result.current.algolithmVersion).toBe(expectAlgolithmVersion);
			});
		});
		test("setの確認(範囲外)", async () => {
			// Arrange
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 実行
			const expectAlgolithmVersion = 2;
			result.current.setAlgolithmVersion(expectAlgolithmVersion);

			// Assert
			await waitFor(() => {
				expect(result.current.algolithmVersion).toBe(1);
			});
		});
	});

	describe("positiveGainの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.positiveGain).toBe(
				initInspectionParam.detection.positiveGain,
			);
			const expectPositiveGain = 50;
			// set
			result.current.setPositiveGain(expectPositiveGain);
			await waitFor(() => {
				expect(result.current.positiveGain).toBe(expectPositiveGain);
			});
		});
	});

	describe("negativeGainの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.negativeGain).toBe(
				initInspectionParam.detection.positiveGain,
			);
			const expectNegativeGain = 220;
			// set
			result.current.setNegativeGain(expectNegativeGain);
			await waitFor(() => {
				expect(result.current.negativeGain).toBe(expectNegativeGain);
			});
		});
	});

	describe("groupingの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.grouping).toBe(
				initInspectionParam.defectGroup.grouping,
			);
			const expectGrouping = true;
			// set
			result.current.setGrouping(expectGrouping);
			await waitFor(() => {
				expect(result.current.grouping).toBe(expectGrouping);
			});
		});
	});

	describe("distanceの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.distance).toBe(
				initInspectionParam.defectGroup.distance,
			);
			const expectDistance = 4;
			// set
			result.current.setDistance(expectDistance);
			await waitFor(() => {
				expect(result.current.distance).toBe(expectDistance);
			});
		});
	});

	describe("modelの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.abnormality).toBe(
				initInspectionParam.defectFilters[0].abnormality,
			);
			const expectAbnormality = 5;
			// set
			result.current.setAbnormality(expectAbnormality);
			await waitFor(() => {
				expect(result.current.abnormality).toBe(expectAbnormality);
			});
		});
	});

	describe("widthの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.width).toBe(
				initInspectionParam.defectFilters[0].width,
			);
			const expectWidth: RangeValue = { min: 6, max: 6 };
			// set
			result.current.setWidth(expectWidth);
			await waitFor(() => {
				expect(result.current.width).toBe(expectWidth);
			});
		});
	});

	describe("heightの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.height).toBe(
				initInspectionParam.defectFilters[0].height,
			);
			const expectHeight: RangeValue = { min: 7, max: 7 };
			// set
			result.current.setHeight(expectHeight);
			await waitFor(() => {
				expect(result.current.height).toBe(expectHeight);
			});
		});
	});

	describe("grayscaleの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.grayscale).toBe(
				initInspectionParam.defectFilters[0].grayscale,
			);
			const expectGrayscale: RangeValue = { min: 8, max: 8 };
			result.current.setGrayscale(expectGrayscale);
			// set
			await waitFor(() => {
				expect(result.current.grayscale).toBe(expectGrayscale);
			});
		});
	});

	describe("grayscaleDiffの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.grayscaleDiff).toBe(
				initInspectionParam.defectFilters[0].grayscaleDiff,
			);
			const expectGrayscaleDiff: RangeValue = { min: 9, max: 9 };
			// set
			result.current.setGrayscaleDiff(expectGrayscaleDiff);
			await waitFor(() => {
				expect(result.current.grayscaleDiff).toBe(expectGrayscaleDiff);
			});
		});
	});

	describe("clippingFovの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.clippingFov).toBe(initInspectionParam.clipping.fov);
			const expectClippingFov = 10;
			// set
			result.current.setClippingFov(expectClippingFov);
			await waitFor(() => {
				expect(result.current.clippingFov).toBe(expectClippingFov);
			});
		});
	});

	describe("defectFilterの 確認", () => {
		test("初期値の確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.defectFilter).toBe(
				initInspectionParam.defectFilters,
			);
		});
	});

	describe("SegSensitivityの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.segSensitivity).toStrictEqual([]);
			const expectSegSensitivity = [1];
			// set
			result.current.setSegSensitivity(expectSegSensitivity);
			await waitFor(() => {
				expect(result.current.segSensitivity).toBe(expectSegSensitivity);
			});
		});
	});

	describe("featureAnglesの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setInspectionParam(initInspectionParam);
			});

			// 初期値
			expect(result.current.featureAngles).toEqual(
				initInspectionParam.defectFeatureExtraction.featureAngles,
			);
			const expectFeatureAngles = [1.1, 2.2, 3.3, 4.4];
			// set
			result.current.setFeatureAngles(expectFeatureAngles);
			await waitFor(() => {
				expect(result.current.featureAngles).toBe(expectFeatureAngles);
			});
		});
	});
});
