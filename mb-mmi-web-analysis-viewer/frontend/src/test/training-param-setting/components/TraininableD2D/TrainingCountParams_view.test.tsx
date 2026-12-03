import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { TrainingCountParams } from "~/features/training-param-setting/components/TraininableD2D/TrainingCountParams";
import * as TrainingCountTypeParams from "~/features/training-param-setting/components/TraininableD2D/TrainingCountTypeParams";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

const trainingCountTypeParamsSpy = vi.spyOn(
	TrainingCountTypeParams,
	"TrainingCountTypeParams",
);

const setTrainingCountType = vi.fn();
const setTrainingCount = vi.fn();
const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);
useTrainingParameterD2DSpy.mockReturnValue({
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 1000,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: true,
	isBlur: true,
	isZoom: false,
	isSegmentation: false,
	setTrainingCountType,
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount,
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness: vi.fn(),
	setIsBlur: vi.fn(),
	setIsZoom: vi.fn(),
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
});

describe("TrainingCountParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("初期表示: TrainingCountTypeParamsが表示されること", () => {
		// Arrange: フックの戻り値は上でモック済み
		// Act
		render(<TrainingCountParams />);

		// Assert
		expect(trainingCountTypeParamsSpy).toBeCalledWith(
			expect.objectContaining({
				countType: "Epoch",
				count: 1000,
				setCountType: setTrainingCountType,
				setCount: setTrainingCount,
				min: 1,
				max: 100000,
			}),
			{},
		);
	});
});
