import { describe, expect, test } from "vitest";
import type {
	DefectFilter,
	Design,
	DesignLayer,
	InspectionParam,
	JobType,
} from "~/features/recipe/types";
import { validateInspection } from "~/features/recipe/validators/validateInspection";

const d2dmodels = ["d2dmodel"];
const d2dbmodels = ["d2dbmodel"];

const defaultPreprocessing = {
	brightnessContrastCorrection: false,
	clipLimit: 0,
	blockSize: 0,
	blur: false,
	sigmaColor: 0,
	sigmaSpace: 0,
	zoom: false,
	zoomRatio: 0,
};

const defaultDefectGroup = {
	grouping: false,
	distance: 0,
};

const defaultClipping = {
	fov: 0,
};

const defaultDefectFeatureExtraction = {
	featureAngles: [0.0, 45.0, 90.0, 135.0],
};

describe("validateInspection - validateDetection の確認", async () => {
	const design: Design = {
		enabled: true,
		designType: "Custom",
		designLayer: [],
	};

	test("jobType=Trainable D2D,存在するmodelの場合、成功", async () => {
		const inspection = {
			preprocessing: defaultPreprocessing,
			detection: {
				model: "d2dmodel",
				threshold: 0,
				toleranceDistance: 0,
				positiveGain: 0,
				negativeGain: 0,
				searchArea: 0,
				matchingDownscaleFactor: 3,
				algorithmVersion: 2,
			},
			defectFeatureExtraction: defaultDefectFeatureExtraction,
			defectGroup: defaultDefectGroup,
			clipping: defaultClipping,
			defectFilters: [],
		};
		const errors = validateInspection(
			inspection,
			"Trainable D2D",
			d2dmodels,
			design,
		);
		expect(errors.length).toEqual(0);
	});

	test("jobType=Trainable D2DB,存在するmodelの場合、成功", async () => {
		const inspection = {
			preprocessing: defaultPreprocessing,
			detection: {
				model: "d2dbmodel",
				threshold: 0,
				toleranceDistance: 0,
				positiveGain: 0,
				negativeGain: 0,
				searchArea: 0,
				matchingDownscaleFactor: 3,
				algorithmVersion: 2,
			},
			defectFeatureExtraction: defaultDefectFeatureExtraction,
			defectGroup: defaultDefectGroup,
			clipping: defaultClipping,
			defectFilters: [],
		};
		const errors = validateInspection(
			inspection,
			"Trainable D2DB",
			d2dbmodels,
			design,
		);
		expect(errors.length).toEqual(0);
	});

	test("jobType=Trainable D2D,存在しないmodelの場合、失敗", async () => {
		const inspection = {
			preprocessing: defaultPreprocessing,
			detection: {
				model: "test",
				threshold: 0,
				toleranceDistance: 0,
				positiveGain: 0,
				negativeGain: 0,
				searchArea: 0,
				matchingDownscaleFactor: 3,
				algorithmVersion: 2,
			},
			defectFeatureExtraction: defaultDefectFeatureExtraction,
			defectGroup: defaultDefectGroup,
			clipping: defaultClipping,
			defectFilters: [],
		};
		const errors = validateInspection(
			inspection,
			"Trainable D2D",
			d2dmodels,
			design,
		);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["inspection", "detection", "model"]);
	});

	test("jobType=Trainable D2DB,存在しないmodelの場合、失敗", async () => {
		const inspection = {
			preprocessing: defaultPreprocessing,
			detection: {
				model: "test",
				threshold: 0,
				toleranceDistance: 0,
				positiveGain: 0,
				negativeGain: 0,
				searchArea: 0,
				matchingDownscaleFactor: 3,
				algorithmVersion: 2,
			},
			defectFeatureExtraction: defaultDefectFeatureExtraction,
			defectGroup: defaultDefectGroup,
			clipping: defaultClipping,
			defectFilters: [],
		};
		const errors = validateInspection(
			inspection,
			"Trainable D2DB",
			d2dbmodels,
			design,
		);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["inspection", "detection", "model"]);
	});
});

describe("validateInspection - DefectFilterLayers の確認", async () => {
	const baseInspection: InspectionParam = {
		preprocessing: expect.anything(),
		detection: expect.anything(),
		defectFeatureExtraction: expect.anything(),
		defectGroup: expect.anything(),
		clipping: expect.anything(),
		defectFilters: [],
	};
	const baseDefectFilter: DefectFilter = {
		abnormality: 0,
		width: expect.anything(),
		height: expect.anything(),
		grayscale: expect.anything(),
		grayscaleDiff: expect.anything(),
		layer: [],
		layerCoverage: 0,
		layerOverlap: 1,
	};
	const validDetectionJobType: JobType = "Matching";
	const designLayer: DesignLayer[] = [
		{
			layerID: 1,
			layers: [],
		},
		{
			layerID: 2,
			layers: [],
		},
		{
			layerID: 3,
			layers: [],
		},
	];
	const design: Design = {
		enabled: true,
		designType: "Imported",
		designLayer: designLayer,
	};

	test("design無効の場合、成功", async () => {
		const defectFilters: DefectFilter[] = [
			{
				...baseDefectFilter,
				layer: [0],
			},
		];
		const inspection = { ...baseInspection, defectFilters };

		const errors = validateInspection(
			inspection,
			validDetectionJobType,
			d2dmodels,
			{
				enabled: false,
				designType: "Imported",
				designLayer: designLayer,
			},
		);
		expect(errors.length).toEqual(0);
	});

	test("designType=Customの場合、成功", async () => {
		const defectFilters: DefectFilter[] = [
			{
				...baseDefectFilter,
				layer: [0],
			},
		];
		const inspection = { ...baseInspection, defectFilters };

		const errors = validateInspection(
			inspection,
			validDetectionJobType,
			d2dmodels,
			{
				enabled: true,
				designType: "Custom",
				designLayer: designLayer,
			},
		);
		expect(errors.length).toEqual(0);
	});

	test("layerId未指定の場合、成功", async () => {
		const defectFilters: DefectFilter[] = [
			{
				...baseDefectFilter,
				layer: [],
			},
		];
		const inspection = { ...baseInspection, defectFilters };

		const errors = validateInspection(
			inspection,
			validDetectionJobType,
			d2dmodels,
			design,
		);
		expect(errors.length).toEqual(0);
	});

	test("layerIdがDesignLayerに含まれている場合、成功", async () => {
		const defectFilters: DefectFilter[] = [
			{
				...baseDefectFilter,
				layer: [1],
			},
		];
		const inspection = { ...baseInspection, defectFilters };
		const errors = validateInspection(
			inspection,
			validDetectionJobType,
			d2dmodels,
			design,
		);
		expect(errors.length).toEqual(0);
	});

	test("layerIdがDesignLayerに含まれていない場合、失敗", async () => {
		// 1,3番目のLayerIdが含まれていない
		const defectFilters: DefectFilter[] = [
			{
				...baseDefectFilter,
				layer: [0],
			},
			{
				...baseDefectFilter,
				layer: [3],
			},
			{
				...baseDefectFilter,
				layer: [1, 4, 5],
			},
		];
		const inspection = { ...baseInspection, defectFilters };
		const errors = validateInspection(
			inspection,
			validDetectionJobType,
			d2dmodels,
			design,
		);
		expect(errors.length).toEqual(2);
		expect(errors[0].loc).toEqual([
			"inspection",
			"Defect Filter Setting",
			0,
			"Layer",
		]);
		expect(errors[0].msg).toEqual("0 is not in Design Layer IDs.");

		expect(errors[1].loc).toEqual([
			"inspection",
			"Defect Filter Setting",
			2,
			"Layer",
		]);
		expect(errors[1].msg).toEqual("4, 5 is not in Design Layer IDs.");
	});
});
