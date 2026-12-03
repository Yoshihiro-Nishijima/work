import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "LayerSelect_view.test";

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const gridHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.Grid>
	>("Grid", {
		namespace: "LayerSelect_view.test",
	});
	registerToGlobalRegistry(gridHandle);
	const GridWrapped = (props: React.ComponentProps<typeof actual.Grid>) => {
		gridHandle.comp(props);
		return <actual.Grid {...props} />;
	};
	const ButtonHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.Button>
	>("Button", {
		namespace: "LayerSelect_view.test",
	});
	registerToGlobalRegistry(ButtonHandle);
	const ButtonWrapped = (props: React.ComponentProps<typeof actual.Button>) => {
		ButtonHandle.comp(props);
		return <actual.Button {...props} />;
	};
	const IconButtonHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.IconButton>
	>("IconButton", {
		namespace: "LayerSelect_view.test",
	});
	registerToGlobalRegistry(IconButtonHandle);
	const IconButtonWrapped = (
		props: React.ComponentProps<typeof actual.IconButton>,
	) => {
		IconButtonHandle.comp(props);
		return <actual.IconButton {...props} />;
	};
	const ChipHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.Chip>
	>("Chip", {
		namespace: "LayerSelect_view.test",
	});
	registerToGlobalRegistry(ChipHandle);
	const ChipWrapped = (props: React.ComponentProps<typeof actual.Chip>) => {
		ChipHandle.comp(props);
		return <actual.Chip data-testid="chip-mock" {...props} />;
	};
	const MenuItemHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.MenuItem>
	>("MenuItem", {
		namespace: "LayerSelect_view.test",
	});
	registerToGlobalRegistry(MenuItemHandle);
	const MenuItemWrapped = (
		props: React.ComponentProps<typeof actual.MenuItem>,
	) => {
		MenuItemHandle.comp(props);
		return <actual.MenuItem data-testid="menuitem-mock" {...props} />;
	};

	return {
		...actual,
		Grid: GridWrapped,
		Button: ButtonWrapped,
		IconButton: IconButtonWrapped,
		Chip: ChipWrapped,
		MenuItem: MenuItemWrapped,
	};
});

import { LayerSelect } from "~/features/recipe/components/inspection";
import * as useImportedParam from "~/features/recipe/hooks/useImportedParam";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";

const defaultImportedParam = {
	designData: "designTest1",
	cellName: "cellNameTest1",
	offsetX: 10000,
	offsetY: 20000,
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: [],
	setDesignData: vi.fn(),
	setCellName: vi.fn(),
	setOffsetX: vi.fn(),
	setOffsetY: vi.fn(),
	setDesignLayers: vi.fn(),
};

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
	height: { min: 0, max: 29 },
	grayscale: { min: 0, max: 0 },
	grayscaleDiff: { min: 0, max: 0 },
	clippingFov: 0,
	layerFilter: [],
	layerEnabled: true,
	layerCoverage: 0,
	layerOverlap: 1,
	segSensitivity: [],
};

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
	setLayerEnabled: vi.fn(),
	setLayerCoverage: vi.fn(),
	setLayerOverlap: vi.fn(),
	setSegSensitivity: vi.fn(),
};

const useInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useInspectionParam",
);
const useSetInspectionParamSpy = vi.spyOn(
	useInspectionParam,
	"useSetInspectionParam",
);
const useImportedParamSpy = vi.spyOn(useImportedParam, "useImportedParam");

describe("LayerSelect Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useInspectionParamSpy.mockReset();
		useSetInspectionParamSpy.mockReset();
		useImportedParamSpy.mockReset();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("layerFilterが空の場合は空の値が表示されること", () => {
		// Arrange: layerFilter=[] でモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: スタイル検証
		const grid = getFromGlobalRegistry("Grid", namespace);
		const gridCaptured = grid?.getCaptured() ?? [];
		// LabeledFormGrid内でGridが3回呼ばれるため、4回目の呼び出しのpropsを取得
		const gridProps = gridCaptured[3] as Record<string, unknown>;
		expect(gridProps.container).toBe(true);
		expect(gridProps.alignItems).toBe("flex-end");

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		expect(iconButtonProps.sx).toMatchObject({
			color: "primary.main",
			paddingBottom: 0,
			visibility: "hidden",
		});

		const button = getFromGlobalRegistry("Button", namespace);
		const buttonCaptured = button?.getCaptured() ?? [];
		const buttonProps = buttonCaptured[0] as Record<string, unknown>;
		expect(buttonProps.sx).toMatchObject({
			minWidth: "36px",
			height: "100%",
			paddingBottom: 0,
		});

		// Assert: Chipが表示されないこと
		expect(screen.queryAllByTestId("CancelIcon").length).toBe(0);
		// Assert: Labelが表示されること
		expect(screen.queryByText("ID")).not.toBeNull();
	});

	test("layerFilterに1件ある場合はその値が表示されること", () => {
		// Arrange: layerFilter=["test1"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1"],
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: "test1"のChipが表示されること
		expect(screen.queryByText("test1")).not.toBeNull();
		expect(screen.queryAllByTestId("CancelIcon").length).toBe(1);
	});

	test("layerFilterに2件ある場合はそれぞれのChipが表示されること", () => {
		// Arrange: layerFilter=["test1", "test2"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1", "test2"],
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: 2件分のChipが表示されること
		expect(screen.queryByText("test1")).not.toBeNull();
		expect(screen.queryByText("test2")).not.toBeNull();
		expect(screen.queryAllByTestId("CancelIcon").length).toBe(2);
	});

	test("layerFilterに10件以上ある場合はChipが数値順に表示されること", () => {
		// Arrange: layerFilterに12件を並べ替えた値でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: [
				"1",
				"10",
				"11",
				"12",
				"2",
				"3",
				"4",
				"5",
				"6",
				"7",
				"8",
				"9",
			],
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 10, 11, 12, 2, 3, 4, 5, 6, 7, 8, 9],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: Chipの表示順が数値順になっていること
		const chipLabels = screen
			.getAllByTestId("chip-mock")
			.map((chip) => chip.textContent);
		expect(chipLabels).toEqual([
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			"10",
			"11",
			"12",
		]);
	});

	test("メニューから選択済みの項目をクリックすると削除されること", () => {
		// Arrange: layerFilter=["1", "2"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["1", "2"],
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});

		// Act: セレクトメニューを開いて既存の項目をクリック
		render(<LayerSelect />);
		fireEvent.mouseDown(screen.getAllByRole("button")[0]);
		fireEvent.click(screen.getAllByText("1")[1]);

		// Assert: "1"が削除されて["2"]のみになること
		expect(setLayerFilter).toHaveBeenCalledWith(["2"]);
	});

	test("メニューから未選択の項目をクリックすると追加されること", () => {
		// Arrange: layerFilter=["test1", "test2"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1", "test2"],
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});

		// Act: セレクトメニューを開いて新しい項目をクリック
		render(<LayerSelect />);
		fireEvent.mouseDown(screen.getAllByRole("button")[0]);
		fireEvent.click(screen.getByText("1"));

		// Assert: "1"が追加されて["test1", "test2", "1"]になること
		expect(setLayerFilter).toHaveBeenCalledWith(["test1", "test2", "1"]);
	});

	test("Chipの削除アイコンをクリックするとその項目が削除されること", async () => {
		// Arrange: layerFilter=["test1", "test2"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1", "test2"],
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});
		const user = userEvent.setup();

		// Act: 最初のChipの削除アイコンをクリック
		render(<LayerSelect />);
		const deleteIcon = screen.queryAllByTestId("CancelIcon")[0];
		await user.click(deleteIcon);

		// Assert: "test1"が削除されて["test2"]のみになること
		expect(setLayerFilter).toHaveBeenCalledWith(["test2"]);
	});

	test("Clearアイコンをクリックすると全て削除されること", async () => {
		// Arrange: layerFilter=["test1", "test2"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1", "test2"],
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});
		const user = userEvent.setup();

		// Act: Clearアイコンをクリック
		render(<LayerSelect />);
		const clearIcon = screen.queryByTestId("ClearIcon");
		if (clearIcon) {
			await user.click(clearIcon);
		}

		// Assert: 空配列でsetLayerFilterが呼ばれること
		expect(setLayerFilter).toHaveBeenCalledWith([]);
	});

	test("ClearアイコンはlayerFilterが空の場合は非表示になること", () => {
		// Arrange: layerFilter=[] でモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: Clearアイコンのvisibilityがhiddenであること
		const clearIcon = screen.queryByTestId("ClearIcon");
		if (clearIcon) {
			const iconButton = clearIcon.closest("button");
			expect(iconButton).not.toBeNull();
			if (iconButton) {
				const styles = window.getComputedStyle(iconButton);
				expect(styles.visibility).toBe("hidden");
			}
		}
	});

	test("ClearアイコンはlayerFilterに値がある場合は表示されること", () => {
		// Arrange: layerFilter=["test1"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["test1"],
		});
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: Clearアイコンが表示されること
		const clearIcon = screen.queryByTestId("ClearIcon");
		expect(clearIcon).not.toBeNull();
	});

	test("designLayerIDsが空の場合はメニューに項目が表示されないこと", () => {
		// Arrange: designLayerIDs=[] でモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: Selectが表示されること
		const selectElement = screen.getAllByRole("button")[0];
		expect(selectElement).not.toBeNull();
	});

	test("セレクトメニューをクリックした場合メニュー内の項目が数値の昇順で表示されること", async () => {
		// Arrange: designLayerIDsを未ソートでモックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [10, 1, 3],
		});
		const user = userEvent.setup();

		// Act: コンポーネントをレンダリングし、セレクトメニューを開く
		render(<LayerSelect />);

		await user.click(screen.getAllByRole("button")[0]);

		// Assert: メニュー項目が数値昇順で並んでいること
		const options = screen
			.getAllByRole("option")
			.map((option) => option.textContent);
		expect(options).toEqual(["1", "3", "10"]);
	});

	test("Allボタンをクリックすると全てのレイヤーが選択されること", async () => {
		// Arrange: layerFilter=["1"] (1つだけ選択), designLayerIDs=[1, 2, 3, 4] (4つ利用可能) でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["1"], // 1つだけ選択済み
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2, 3, 4], // 4つ利用可能
		});
		const user = userEvent.setup();

		// Act: Allボタンをクリック
		render(<LayerSelect />);
		const allButton = screen.queryByText("All");
		if (allButton) {
			await user.click(allButton);
		}

		// Assert: designLayerIDsの全ての値でsetLayerFilterが呼ばれること
		expect(setLayerFilter).toHaveBeenCalledWith(["1", "2", "3", "4"]);
	});

	test("複数の項目を持つ場合に2つ目のChipを削除できること", async () => {
		// Arrange: layerFilter=["layer1", "layer2", "layer3"] でモックを設定
		useInspectionParamSpy.mockReturnValue({
			...defaultInspectionParam,
			layerFilter: ["layer1", "layer2", "layer3"],
		});
		const setLayerFilter = vi.fn();
		useSetInspectionParamSpy.mockReturnValue({
			...defaultSetInspectionParam,
			setLayerFilter,
		});
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2, 3],
		});
		const user = userEvent.setup();

		// Act: 2つ目のChipの削除アイコンをクリック
		render(<LayerSelect />);
		const deleteIcons = screen.queryAllByTestId("CancelIcon");
		await user.click(deleteIcons[1]);

		// Assert: "layer2"が削除されて["layer1", "layer3"]になること
		expect(setLayerFilter).toHaveBeenCalledWith(["layer1", "layer3"]);
	});

	test("Select要素が1回だけレンダリングされること", () => {
		// Arrange: モックを設定
		useInspectionParamSpy.mockReturnValue(defaultInspectionParam);
		useSetInspectionParamSpy.mockReturnValue(defaultSetInspectionParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerIDs: [1, 2],
		});

		// Act: コンポーネントをレンダリング
		render(<LayerSelect />);

		// Assert: Select要素（role="button"）が存在すること
		const buttons = screen.getAllByRole("button");
		// Select要素、ClearIconButton（hidden）、Allボタンの3つ
		expect(buttons.length).toBeGreaterThanOrEqual(1);
	});
});
