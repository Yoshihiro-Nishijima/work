import { type MockInstance, vi } from "vitest";

import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import type { UseInspectionParam } from "~/features/recipe/hooks/useInspectionParam";
import type { DefectFilter } from "~/features/recipe/types";

export function spyInspectionParam({
	brightnessContrastCorrection = false,
	clipLimit = 2,
	blockSize = 256,
	blur = false,
	sigmaColor = 8,
	sigmaSpace = 1,
	zoom = false,
	zoomRatio = 1.0,
	threshold = 0,
	toleranceDistance = 0,
	abnormality = 0,
	clippingFov = 0,
	distance = 0,
	width = { min: 0, max: 0 },
	height = { min: 0, max: 0 },
	grayscale = { min: 0, max: 0 },
	grayscaleDiff = { min: 0, max: 0 },
}): [
	MockInstance<() => UseInspectionParam>,
	{
		setInspectionParam: unknown;
		setModel: unknown;
		setThreshold: unknown;
		setToleranceDistance: unknown;
		setPositiveGain: unknown;
		setNegativeGain: unknown;
		setSearchArea: unknown;
		setGrouping: unknown;
		setAbnormality: unknown;
		setDistance: unknown;
		setWidth: unknown;
		setHeight: unknown;
		setGrayscale: unknown;
		setGrayscaleDiff: unknown;
		setClippingFov: unknown;
		setLayerFilter: unknown;
		setSegSensitivity: unknown;
	},
] {
	const useInspectionParamSpy = vi.spyOn(
		useInspectionParam,
		"useInspectionParam",
	);
	const model = "";
	const positiveGain = 0;
	const negativeGain = 0;
	const searchArea = 0;
	const grouping = false;

	const layerFilter: string[] = [];

	const segSensitivity: number[] = [];
	const defectFilter: DefectFilter[] = [
		{
			abnormality,
			width,
			height,
			grayscale,
			grayscaleDiff,
			layer: [],
			layerEnabled: false,
			layerCoverage: 0,
			layerOverlap: 1,
		},
	];

	useInspectionParamSpy.mockReturnValue({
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
		positiveGain,
		negativeGain,
		searchArea,
		matchingDownscaleFactor: 3,
		algolithmVersion: 2,
		featureAngles: [0.0, 45.0, 90.0, 135.0],
		grouping,
		distance,
		defectFilter,
		abnormality,
		width,
		height,
		grayscale,
		grayscaleDiff,
		clippingFov,
		layerFilter,
		layerEnabled: true,
		layerCoverage: 0,
		layerOverlap: 1,

		segSensitivity,
	});

	const useSetInspectionParamSpy = vi.spyOn(
		useInspectionParam,
		"useSetInspectionParam",
	);
	const setters = {
		setInspectionParam: vi.fn(),
		setBrightnessContrastCorrection: vi.fn(),
		setClipLimit: vi.fn(),
		setBlockSize: vi.fn(),
		setBlur: vi.fn(),
		setSigmaColor: vi.fn(),
		setSigmaSpace: vi.fn(),
		setZoom: vi.fn(),
		setZoomRatio: vi.fn(),
		setModel: vi.fn(),
		setThreshold: vi.fn(),
		setToleranceDistance: vi.fn(),
		setPositiveGain: vi.fn(),
		setNegativeGain: vi.fn(),
		setSearchArea: vi.fn(),
		setMatchingDownscaleFactor: vi.fn(),
		setAlgolithmVersion: vi.fn(),
		setFeatureAngles: vi.fn(),
		setAdc: vi.fn(),
		setAdcModel: vi.fn(),
		setGrouping: vi.fn(),
		setAbnormality: vi.fn(),
		setDistance: vi.fn(),
		setWidth: vi.fn(),
		setHeight: vi.fn(),
		setGrayscale: vi.fn(),
		setGrayscaleDiff: vi.fn(),
		setClippingFov: vi.fn(),
		setLayerFilter: vi.fn(),
		setSegSensitivity: vi.fn(),
		setLayerEnabled: vi.fn(),
		setLayerCoverage: vi.fn(),
		setLayerOverlap: vi.fn(),
	};

	useSetInspectionParamSpy.mockReturnValue(setters);

	return [useInspectionParamSpy, setters];
}
