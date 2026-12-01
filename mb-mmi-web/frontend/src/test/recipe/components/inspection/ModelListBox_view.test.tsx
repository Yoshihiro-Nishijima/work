import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ModelListBox } from "~/features/recipe/components/inspection";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useModels from "~/features/recipe/hooks/useModels";
import * as useJobType from "~/features/recipe/hooks/useRecipeCommonParam";

const defaultInspectionParam = {
	brightnessContrastCorrection: false,
	clipLimit: 2,
	blockSize: 256,
	blur: false,
	sigmaColor: 8,
	sigmaSpace: 1,
	zoom: false,
	zoomRatio: 1.0,
	model: "",
	threshold: 0,
	toleranceDistance: 0,
	positiveGain: 0,
	negativeGain: 0,
	searchArea: 0,
	matchingDownscaleFactor: 3,
	algolithmVersion: 2,
	featureAngles: [0.0, 45.0, 90.0, 135.0],
	adc: false,
	adcModel: "",
	grouping: false,
	distance: 0,
	defectFilter: [],
	abnormality: 0,
	width: { min: 0, max: 0 },
	height: { min: 29, max: 29 },
	grayscale: { min: 0, max: 0 },
	grayscaleDiff: { min: 0, max: 0 },
	clippingFov: 0,
	layerFilter: [],
	layerEnabled: true,
	layerCoverage: 0,
	layerOverlap: 1,
	segSensitivity: [],
};

const setModel = vi.fn();
const defaultSetInspectionParam = {
	setInspectionParam: vi.fn(),
	setBrightnessContrastCorrection: vi.fn(),
	setClipLimit: vi.fn(),
	setBlockSize: vi.fn(),
	setBlur: vi.fn(),
	setSigmaColor: vi.fn(),
	setSigmaSpace: vi.fn(),
	setZoom: vi.fn(),
	setZoomRatio: vi.fn(),
	setModel,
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

const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useModelsSpy = vi.spyOn(useModels, "useModels");

describe("ModelListBox", () => {
	beforeEach(() => {
		useJobTypeSpy.mockReturnValue("Trainable D2D");
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useModelsSpy.mockReturnValue({ models: [], fetchModels: vi.fn() });
	});

	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ModelListBox jobTypeがMatchingの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Matching");

		// Act
		const { container } = render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("ModelListBox jobTypeがD2Dの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		const { container } = render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("ModelListBox jobTypeがC2Cの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("C2C");

		// Act
		const { container } = render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("ModelListBox jobTypeがCameraの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Camera");

		// Act
		const { container } = render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("ModelListBox jobTypeがTrainable D2DBの場合はコンポーネントが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act
		render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(screen.getByRole("combobox", { name: "Model" })).toBeDefined();
	});

	test("ModelListBox jobTypeがTrainable D2Dの場合はコンポーネントが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act
		render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(screen.getByRole("combobox", { name: "Model" })).toBeDefined();
	});

	test("ModelListBox モデルが選択されていない場合は空の値が表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useModelsSpy.mockReturnValue({ models: [], fetchModels: vi.fn() });

		// Act
		render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(screen.queryByDisplayValue("")).not.toBeNull();
	});

	test("ModelListBox 選択されたモデルが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			model: "test1",
		});
		useModelsSpy.mockReturnValue({
			models: ["test1"],
			fetchModels: vi.fn(),
		});

		// Act
		render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(screen.queryByDisplayValue("test1")).not.toBeNull();
	});

	test("ModelListBox 複数のモデルから選択されたモデルが表示されること", () => {
		// Arrange
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			model: "test2",
		});
		useModelsSpy.mockReturnValue({
			models: ["test1", "test2"],
			fetchModels: vi.fn(),
		});

		// Act
		render(<ModelListBox isReadonly={false} />);

		// Assert
		expect(screen.queryByDisplayValue("test2")).not.toBeNull();
	});

	test("ModelListBox isReadonlyがtrueの場合はリストボックスが読み取り専用になること", () => {
		// Arrange
		useModelsSpy.mockReturnValue({
			models: ["test1"],
			fetchModels: vi.fn(),
		});

		// Act
		render(<ModelListBox isReadonly={true} />);

		// Assert
		const input = screen.getByRole("combobox", { name: "Model" });
		expect(input.getAttribute("disabled")).toBe("");
	});

	test("ModelListBox リストボックスが開かれたときにfetchModelsが呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		const fetchModels = vi.fn();
		useModelsSpy.mockReturnValue({
			models: ["test1", "test2"],
			fetchModels,
		});

		// Act
		render(<ModelListBox isReadonly={false} />);
		const combobox = screen.getByRole("combobox", { name: "Model" });
		await user.click(combobox);

		// Assert
		expect(fetchModels).toHaveBeenCalled();
	});

	test("ModelListBox リストからモデルを選択するとsetModelが呼び出されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useModelsSpy.mockReturnValue({
			models: ["model1", "model2", "model3"],
			fetchModels: vi.fn(),
		});

		// Act
		render(<ModelListBox isReadonly={false} />);
		const combobox = screen.getByRole("combobox", { name: "Model" });
		await user.click(combobox);
		const option = screen.getByRole("option", { name: "model2" });
		await user.click(option);

		// Assert
		expect(setModel).toHaveBeenCalledWith("model2");
	});
});
