import { afterEach, describe, expect, test, vi } from "vitest";

import { ky } from "lib/ky";
import { API_URL } from "~/config";
import {
	ensureADCCompatibility,
	getRecipeModeParam,
	mergeDefault,
} from "~/features/recipe/api/getRecipeModeParam";

const defaultData = {
	fileID: "MB-MMI-Mode",
	version: 1,
	revision: 1,
	comment: "",
	matching: {
		layerType: "All",
		searchArea: 96,
		matchingArea: "Original",
		matchingMethod: "Grad-DL",
		erosionMitigation: "Off",
		alignmentMode: "Auto",
		reductionRatio: "1/1",
	},
	inspection: {
		preprocessing: {
			brightnessContrastCorrection: false,
			clipLimit: 2,
			blockSize: 256,
			blur: false,
			sigmaColor: 8,
			sigmaSpace: 1,
			zoom: false,
			zoomRatio: 1,
		},
		detection: {
			model: "",
			threshold: 3.0,
			toleranceDistance: 1,
			positiveGain: 100,
			negativeGain: 100,
			searchArea: 0,
			matchingDownscaleFactor: 3,
			algorithmVersion: 1,
		},
		defectFeatureExtraction: {
			featureAngles: [0.0, 45.0, 90.0, 135.0],
		},
		defectGroup: {
			grouping: false,
			distance: 10,
		},
		defectFilters: [
			{
				abnormality: 0.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
			{
				abnormality: 30.0,
				width: {
					min: 0.0,
					max: 12000.0,
				},
				height: {
					min: 0.0,
					max: 12000.0,
				},
				grayscale: {
					min: 0,
					max: 255,
				},
				grayscaleDiff: {
					min: -255,
					max: 255,
				},
				layer: [],
				layerCoverage: 0,
				layerOverlap: 1,
			},
		],
		clipping: {
			fov: 1.024,
		},
		segSensitivity: [],
	},
	adc: {
		enabled: false,
		model: "",
		uploadClasses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
	},
	correction: {
		correctionMagX: 1.0,
		correctionMagY: 1.0,
		correctionRotation: 0.0,
		digitalABCC: {
			enabled: false,
			method: "Deep Curve Estimation",
			percentileThreshold: 0,
			downscalingFactor: 8,
			contrastGain: 1.5,
			brightnessBias: 0,
			midtones: 128,
			shadows: 0,
			highlights: 255,
		},
	},
};
const jobName = "testJob";
const areaNo = 1;
describe("getRecipeModeParam 確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
	});

	test("正常系の確認 モックデータが取得できること", async () => {
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(defaultData))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getRecipeModeParam(
			jobName,
			areaNo,
			controller.signal,
		);
		expect(response).toStrictEqual(defaultData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(
			`results/${jobName}/recipe/modes/${areaNo}`,
			{
				signal: controller.signal,
			},
		);
	});

	test("異常系の確認 : 不正な型 RecipeModeParamでないデータを受信した場合はデフォルトとマージして返すこと", async () => {
		const invalidData = { fileID: "MB-MMI-Mode" };
		const getSpy = vi.spyOn(ky, "get").mockReturnValue({
			json: () => Promise.resolve(JSON.parse(JSON.stringify(invalidData))),
		} as ReturnType<typeof ky.get>);
		const controller = new AbortController();
		const response = await getRecipeModeParam(
			jobName,
			areaNo,
			controller.signal,
		);
		expect(response).toStrictEqual(defaultData);
		expect(getSpy).toHaveBeenCalledTimes(1);
		expect(getSpy).toHaveBeenCalledWith(
			`results/${jobName}/recipe/modes/${areaNo}`,
			{
				signal: controller.signal,
			},
		);
	});

	test("異常系の確認 : HTTPエラー エラーコードを受信した場合、 例外を投げること", async () => {
		const response = new Response(undefined, { status: 404 });
		const request = new Request(
			`${API_URL}/results/${jobName}/recipe/modes/${areaNo}`,
		);
		const { HTTPError } = await import("ky");
		const notFound = new HTTPError(response, request, {
			method: "GET",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		vi.spyOn(ky, "get").mockImplementation(() => {
			throw notFound;
		});
		const controller = new AbortController();
		await expect(
			getRecipeModeParam(jobName, areaNo, controller.signal),
		).rejects.toThrowError();
	});
});

describe("mergeDefault", () => {
	test("versionはデフォルトを使用する", () => {
		const mode = mergeDefault({ version: 0 });
		expect(mode.version).toEqual(1);
	});

	test("revisionはデフォルトを使用する", () => {
		const mode = mergeDefault({ revision: 0 });
		expect(mode.revision).toEqual(1);
	});

	test("adc.uploadClassesはオリジナルを使用する", () => {
		const mode = mergeDefault({ adc: { uploadClasses: [5] } });
		expect(mode.adc?.uploadClasses).toEqual([5]);
	});

	test("adc.uploadClassesが無いときはデフォルトを使用する", () => {
		const mode = mergeDefault({});
		expect(mode.adc?.uploadClasses).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
	});
});

describe("ADC後方互換性", () => {
	test("modeが空オブジェクトのとき", () => {
		const mode = {};
		ensureADCCompatibility(mode);
		expect(mode).toEqual({});
	});

	test("inspectionにdetectionが存在しないとき", () => {
		const mode = { inspection: {} };
		ensureADCCompatibility(mode);
		expect(mode).toEqual({ inspection: {} });
	});

	test("detectionが空オブジェクトのとき", () => {
		const mode = { inspection: { detection: {} } };
		ensureADCCompatibility(mode);
		expect(mode).toEqual({
			inspection: { detection: {} },
			adc: {},
		});
	});

	test("adcを引き継ぐ", () => {
		const mode = { inspection: { detection: { adc: true } } };
		ensureADCCompatibility(mode);
		expect(mode).toEqual({
			inspection: { detection: {} },
			adc: { enabled: true },
		});
	});

	test("adcModelを引き継ぐ", () => {
		const mode = { inspection: { detection: { adcModel: "model" } } };
		ensureADCCompatibility(mode);
		expect(mode).toEqual({
			inspection: { detection: {} },
			adc: { model: "model" },
		});
	});
});
