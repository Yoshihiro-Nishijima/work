import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { ReExecuteParam } from "~/features/recipe/types";
import * as validateAdc from "~/features/recipe/validators/validateAdc";
import * as validateDesign from "~/features/recipe/validators/validateDesign";
import * as validateInspection from "~/features/recipe/validators/validateInspection";
import * as validateMatching from "~/features/recipe/validators/validateMatching";
import { fetchAndValidateReExecuteParam } from "~/features/recipe/validators/validateReExecuteParam";
import * as validateUpload from "~/features/recipe/validators/validateUpload";

const validateUploadSpy = vi.spyOn(validateUpload, "validateUpload");
const validateAdcSpy = vi.spyOn(validateAdc, "validateAdc");
const validateInspectionSpy = vi.spyOn(
	validateInspection,
	"validateInspection",
);
const validateMatchingSpy = vi.spyOn(validateMatching, "validateMatching");
const validateDesignSpy = vi.spyOn(validateDesign, "validateDesign");

const defaultReExecuteParam: ReExecuteParam = {
	common: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
		jobType: "Matching",
		numDefects: 0,
		design: {
			enabled: false,
			designType: "Imported",
			manualLayout: {
				category: "V-Line",
				tone: "Clear",
				sizeX: 0,
				pitchX: 0,
				shiftX: 0,
				sizeY: 0,
				pitchY: 0,
				shiftY: 0,
			},
			designData: "",
			cellName: "",
			offsetX: 0,
			offsetY: 0,
			designLayer: [
				{
					layerID: 0,
					type: "Target",
					tone: "Clear",
					process: "Normal",
					layers: [
						{
							layerNo: 0,
							dataType: 0,
							filterDilationX: 0,
							filterDilationY: 0,
						},
					],
				},
			],
		},
		outputDesignBasedDefectCoords: false,
		upload: [
			{
				enabled: false,
				server: "",
				defectImages: false,
				umMarker: false,
			},
		],
	},
	modes: [
		{
			no: 1,
			mode: {
				fileID: "",
				version: 0,
				revision: 0,
				comment: "",
				matching: {
					layerType: "All",
					searchArea: 0,
					matchingArea: "Original",
					matchingMethod: "Grad-DL",
					erosionMitigation: "Off",
					alignmentMode: "Auto",
					reductionRatio: "1/1",
				},
				inspection: {
					preprocessing: {
						brightnessContrastCorrection: false,
						clipLimit: 0,
						blockSize: 0,
						blur: false,
						sigmaColor: 0,
						sigmaSpace: 0,
						zoom: false,
						zoomRatio: 0,
					},
					detection: {
						model: "",
						threshold: 0,
						toleranceDistance: 0,
						positiveGain: 0,
						negativeGain: 0,
						searchArea: 0,
						algorithmVersion: 0,
						matchingDownscaleFactor: 0,
					},
					defectFeatureExtraction: { featureAngles: [0, 0, 0, 0] },
					defectGroup: {
						grouping: false,
						distance: 0,
					},
					clipping: { fov: 0 },
					defectFilters: [
						{
							abnormality: 0,
							width: { min: 0, max: 100 },
							height: { min: 0, max: 100 },
							grayscale: { min: 0, max: 100 },
							grayscaleDiff: { min: 0, max: 100 },
							layer: [0],
							layerEnabled: true,
							layerCoverage: 0,
							layerOverlap: 1,
						},
					],
					segSensitivity: [0],
				},
				adc: { enabled: false, model: "", uploadClasses: [0] },
				correction: {
					correctionMagX: 0,
					correctionMagY: 0,
					correctionRotation: 0,
					digitalABCC: {
						enabled: false,
						method: "Deep Curve Estimation",
						percentileThreshold: 0,
						downscalingFactor: 0,
						contrastGain: 0,
						brightnessBias: 0,
						shadows: 0,
						midtones: 0,
						highlights: 0,
					},
				},
			},
		},
	],
};

describe("fetchAndValidateの確認", async () => {
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("検証対象モード：全て、バリデーション成功", async () => {
		validateDesignSpy.mockReturnValue([]);
		validateUploadSpy.mockReturnValue([]);
		validateInspectionSpy.mockReturnValue([]);
		validateAdcSpy.mockReturnValue([]);
		validateMatchingSpy.mockReturnValue([]);
		const errors = await fetchAndValidateReExecuteParam(
			defaultReExecuteParam,
			[0, 1, 2, 3],
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
		);
		expect(errors.length).toEqual(0);
	});

	test("検証対象モード：なし、バリデーションエラー発生", async () => {
		validateUploadSpy.mockReturnValue([
			{ type: "value_error", msg: "error", loc: ["upload"] },
		]);
		validateDesignSpy.mockReturnValue([
			{ type: "value_error", msg: "error", loc: ["design"] },
		]);
		validateInspectionSpy.mockReturnValue([]);
		validateAdcSpy.mockReturnValue([]);
		validateMatchingSpy.mockReturnValue([]);
		const errors = await fetchAndValidateReExecuteParam(
			defaultReExecuteParam,
			[],
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
		);
		expect(errors.length).toEqual(2);
		expect(errors[0].loc).toEqual(["upload"]);
		expect(errors[1].loc).toEqual(["design"]);

		expect(validateInspectionSpy).not.toBeCalled();
		expect(validateAdcSpy).not.toBeCalled();
		expect(validateMatchingSpy).not.toBeCalled();
	});

	test("検証対象モード：MATCHING、バリデーションエラー発生", async () => {
		validateUploadSpy.mockReturnValue([]);
		validateDesignSpy.mockReturnValue([]);
		validateInspectionSpy.mockReturnValue([]);
		validateAdcSpy.mockReturnValue([]);
		validateMatchingSpy.mockReturnValue([
			{ type: "value_error", msg: "error", loc: ["matching"] },
		]);
		const errors = await fetchAndValidateReExecuteParam(
			defaultReExecuteParam,
			[1],
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
		);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["modes", 0, "mode", "matching"]);

		expect(validateInspectionSpy).not.toBeCalled();
		expect(validateAdcSpy).not.toBeCalled();
	});

	test("検証対象モード：INSPECTION、バリデーションエラー発生", async () => {
		validateUploadSpy.mockReturnValue([]);
		validateDesignSpy.mockReturnValue([]);
		validateInspectionSpy.mockReturnValue([
			{ type: "value_error", msg: "error", loc: ["inspection"] },
		]);
		validateAdcSpy.mockReturnValue([]);
		validateMatchingSpy.mockReturnValue([]);
		const errors = await fetchAndValidateReExecuteParam(
			defaultReExecuteParam,
			[2],
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
		);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["modes", 0, "mode", "inspection"]);

		expect(validateAdcSpy).not.toBeCalled();
		expect(validateMatchingSpy).not.toBeCalled();
	});

	test("検証対象モード：ADC、バリデーションエラー発生", async () => {
		validateUploadSpy.mockReturnValue([]);
		validateDesignSpy.mockReturnValue([]);
		validateInspectionSpy.mockReturnValue([]);
		validateAdcSpy.mockReturnValue([
			{ type: "value_error", msg: "error", loc: ["adc"] },
		]);
		validateMatchingSpy.mockReturnValue([]);
		const errors = await fetchAndValidateReExecuteParam(
			defaultReExecuteParam,
			[3],
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
			() => Promise.resolve([]),
		);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["modes", 0, "mode", "adc"]);

		expect(validateInspectionSpy).not.toBeCalled();
		expect(validateMatchingSpy).not.toBeCalled();
	});
});
