import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Suspense } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

interface IconButtonProps extends Record<string, unknown> {}
interface TypographyProps extends Record<string, unknown> {}

const namespace = "TestRun_view.test";

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const iconButtonHandle = defineComponentCapture<IconButtonProps>(
		"IconButton",
		{
			testId: "iconbutton-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "ICONBUTTON";
			},
			namespace: "TestRun_view.test",
		},
	);
	const typographyHandle = defineComponentCapture<TypographyProps>(
		"Typography",
		{
			testId: "typography-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TYPOGRAPHY";
			},
			namespace: "TestRun_view.test",
		},
	);
	registerToGlobalRegistry(iconButtonHandle);
	registerToGlobalRegistry(typographyHandle);
	return {
		...actual,
		IconButton: iconButtonHandle.comp,
		Typography: typographyHandle.comp,
	};
});

vi.mock("@mui/icons-material/ExpandMore", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ExpandMoreIcon",
		}),
}));

const { AllotmentPaneMock } = vi.hoisted(() => ({
	AllotmentPaneMock: vi.fn(({ children }: { children: React.ReactNode }) => (
		<div>{children}</div>
	)),
}));

vi.mock("allotment", () => ({
	Allotment: Object.assign(
		({ children }: { children: React.ReactNode }) => <div>{children}</div>,
		{
			Pane: AllotmentPaneMock,
		},
	),
}));
import * as TestRunInfoAndDefect from "~/features/info-defectinfo-defects/layouts/TestRunInfoAndDefect";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import * as useResultName from "~/features/misc/hooks/useResultName";
import TestRun from "~/features/misc/layouts/TestRun";
import * as TestRunRecipe from "~/features/misc/layouts/TestRunRecipe";
import * as recipeApi from "~/features/recipe/api";
import * as useRecipeHooks from "~/features/recipe/hooks";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useTestRunState from "~/features/recipe/hooks/useTestRunState";
import * as useUploadServers from "~/features/recipe/hooks/useUploadServers";
import * as TestRunSFovImage from "~/features/s-fov-image/layouts/TestRunSFovImage";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

const useInitRecipeCommonParamSpy = vi.spyOn(
	useRecipeCommonParams,
	"useInitRecipeCommonParam",
);
const setRecipeCommonParam = vi.fn();
useInitRecipeCommonParamSpy.mockReturnValue(setRecipeCommonParam);

const useSetTestRunStateSpy = vi.spyOn(useTestRunState, "useSetTestRunState");
const initTestRunState = vi.fn();
useSetTestRunStateSpy.mockReturnValue({ initTestRunState });

const resultName = "result";
const toolData = "toolData";
const setResultName = vi.fn();
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });

const mfovnoForSEMImage = 2;
const setMfovnoForSEMImage = vi.fn();
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
useMfovnoForSEMImageSpy.mockReturnValue({
	mfovnoForSEMImage,
	setMfovnoForSEMImage,
});

const sfovnoForSEMImage = 2;
const setSfovnoForSEMImage = vi.fn();
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
useSfovnoForSEMImageSpy.mockReturnValue({
	sfovnoForSEMImage,
	setSfovnoForSEMImage,
	initSFovViewSEMImageInfo: vi.fn(),
});

const useImageViewPropSpy = vi.spyOn(useImageViewProp, "useImageViewProp");
useImageViewPropSpy.mockReturnValue({
	imageViewProp: {
		showRoi: false,
		showDefect: false,
		defectAlpha: 0,
		semAlpha: 0,
		showDesignData: false,
		magnification: 0,
		showScale: false,
		showBoxSegmentData: false,
		viewW: 0,
		viewH: 0,
		centerX: 0,
		centerY: 0,
		imageType: "target",
		showCrossData: true,
	},
	setMagnification: vi.fn(),
	setViewWH: vi.fn(),
	setCenterXY: vi.fn(),
	setShowRoi: vi.fn(),
	setShowDefect: vi.fn(),
	setDefectAlpha: vi.fn(),
	setSemAlpha: vi.fn(),
	setShowDesignData: vi.fn(),
	setShowScale: vi.fn(),
	setShowBoxSegmentData: vi.fn(),
	setImageType: vi.fn(),
	setShowCrossData: vi.fn(),
});

const setImageViewDefectAndDesignFn = vi.fn();
const useSetImageViewDefectAndDesignSpy = vi.spyOn(
	useImageViewProp,
	"useSetImageViewDefectAndDesign",
);
useSetImageViewDefectAndDesignSpy.mockReturnValue(
	setImageViewDefectAndDesignFn,
);

const useDesignTypeSpy = vi.spyOn(useRecipeHooks, "useDesignType");

const useJobTypeSpy = vi.spyOn(useRecipeHooks, "useJobType");
useJobTypeSpy.mockReturnValue("Camera");

const useDesignEnabledValueSpy = vi.spyOn(
	useRecipeHooks,
	"useDesignEnabledValue",
);
useDesignEnabledValueSpy.mockReturnValue(false);

const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);
useRecipeCommonParamsSpy.mockReturnValue({
	jobType: "Camera",
	designType: undefined,
	numDefects: 100,
	outputDesignBasedDefectCoords: false,
	uploadParam0: {},
	uploadParam1: {},
	comment: "",
	commonBase: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	},
	jobName: "",
	enableImported: false,
	modeTabIdxes: [],
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setDesignType: vi.fn(),
	setOutputDesignBasedDefectCoords: vi.fn(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
	setComment: vi.fn(),
});

const useUploadServersSpy = vi.spyOn(useUploadServers, "useUploadServers");
useUploadServersSpy.mockReturnValue({
	uploadServers: [],
	fetchUploadServers: vi.fn(),
});

const hasDesignSpy = vi.spyOn(recipeApi, "hasDesign");
const isDefectInspectionSpy = vi.spyOn(recipeApi, "isDefectInspection");

const testRunSFovImageSpy = vi.spyOn(TestRunSFovImage, "TestRunSFovImage");
testRunSFovImageSpy.mockReturnValue(<div>TestRunSFovImage</div>);
const TestRunInfoAndDefectSpy = vi.spyOn(
	TestRunInfoAndDefect,
	"TestRunInfoAndDefect",
);
TestRunInfoAndDefectSpy.mockReturnValue(<div>TestRunInfoAndDefect</div>);
const userMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
userMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);
const testRunRecipeSpy = vi.spyOn(TestRunRecipe, "TestRunRecipe");
testRunRecipeSpy.mockReturnValue(<div>TestRunRecipe</div>);

// 初期表示に関する共通検証
const assertInitialDisplay = () => {
	// Assert: document.titleの検証
	expect(document.title).toBe("Test Run");

	// Assert: ExpandMoreIconが表示されていることの検証
	expect(screen.queryAllByTestId("ExpandMoreIcon")).toHaveLength(4);

	const iconButton = getFromGlobalRegistry("IconButton", namespace);
	const iconButtonCaptured = iconButton?.getCaptured() ?? [];
	const typography = getFromGlobalRegistry("Typography", namespace);
	const typographyCaptured = typography?.getCaptured() ?? [];

	// Assert: 左サイド非表示エリア
	expect(AllotmentPaneMock.mock.calls[0][0]).toMatchObject({
		visible: false,
	});
	const leftOpenIconButtonProps = iconButtonCaptured[0] as Record<
		string,
		unknown
	>;
	expect(leftOpenIconButtonProps["aria-label"]).toBe("open");
	expect(leftOpenIconButtonProps.style).toMatchObject({
		transform: "rotate(270deg)",
	});

	// Assert: Recipe表示エリア
	expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
		visible: true,
	});
	const RecipeAreaTypographyProps = typographyCaptured[0] as Record<
		string,
		unknown
	>;
	expect(RecipeAreaTypographyProps.children).toBe("Recipe");
	const leftCloseIconButtonProps = iconButtonCaptured[1] as Record<
		string,
		unknown
	>;
	expect(leftCloseIconButtonProps["aria-label"]).toBe("close");
	expect(leftCloseIconButtonProps.style).toMatchObject({
		transform: "rotate(90deg)",
	});
	expect(screen.queryByText("TestRunRecipe")).not.toBeNull();

	// Assert: SEM画像表示エリア
	expect(AllotmentPaneMock.mock.calls[2][0]).toMatchObject({
		maxSize: Number.POSITIVE_INFINITY,
	});
	expect(screen.queryByText("TestRunSFovImage")).not.toBeNull();

	// Assert: ImageInfo, Defect表示エリア
	expect(AllotmentPaneMock.mock.calls[3][0]).toMatchObject({
		visible: true,
	});
	const ImageInfoDefectAreaTypographyProps = typographyCaptured[1] as Record<
		string,
		unknown
	>;
	expect(ImageInfoDefectAreaTypographyProps.children).toBe("Image Info");

	const rightCloseIconButtonProps = iconButtonCaptured[2] as Record<
		string,
		unknown
	>;
	expect(rightCloseIconButtonProps["aria-label"]).toBe("close");
	expect(rightCloseIconButtonProps.style).toMatchObject({
		transform: "rotate(270deg)",
	});
	expect(screen.queryByText("TestRunInfoAndDefect")).not.toBeNull();

	// Assert: 右サイド非表示エリア
	expect(AllotmentPaneMock.mock.calls[5][0]).toMatchObject({
		visible: false,
	});
	const rightOpenIconButtonProps = iconButtonCaptured[3] as Record<
		string,
		unknown
	>;
	expect(rightOpenIconButtonProps["aria-label"]).toBe("open");
	expect(rightOpenIconButtonProps.style).toMatchObject({
		transform: "rotate(90deg)",
	});

	// Assert: ユーザーメニューバー
	expect(screen.queryByText("UserMenuBar")).not.toBeNull();
};

const testResultName = "result1";
const testMfovNo = 123;
const testSfovNo = 456;

describe("TestRun", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		isDefectInspectionSpy.mockReset();
		hasDesignSpy.mockReset();
		useDesignTypeSpy.mockReset();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("pathParams.lengthが1の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		Object.defineProperty(window, "location", {
			value: { pathname: `/test-run/${testResultName}` },
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		expect(setResultName).toHaveBeenCalledWith("");
		expect(setRecipeCommonParam).toHaveBeenCalledWith("");
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(initTestRunState).toHaveBeenCalledWith(-1, -1);
	});

	test("pathParams.lengthが2でfovNos.lengthが1の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		// URLパスを /test-run/result1/123 に設定
		Object.defineProperty(window, "location", {
			value: { pathname: `/test-run/${testResultName}/${testMfovNo}` },
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: fovNos.length < 2 なので resultName は取得できるが mFovNo, sFovNo は -1
		expect(setResultName).toHaveBeenCalledWith(testResultName);
		expect(setRecipeCommonParam).toHaveBeenCalledWith(testResultName);
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(initTestRunState).toHaveBeenCalledWith(-1, -1);
	});

	test("pathParams.lengthとfovNos.lengthが2の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		// URLパスを /test-run/result1/123-456 に設定
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/test-run/${testResultName}/${testMfovNo}-${testSfovNo}`,
			},
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		expect(setResultName).toHaveBeenCalledWith(testResultName);
		expect(setRecipeCommonParam).toHaveBeenCalledWith(testResultName);
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(testMfovNo);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(testSfovNo);
		expect(initTestRunState).toHaveBeenCalledWith(testMfovNo, testSfovNo);
	});

	test("pathParams.lengthとfovNos.lengthが2の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		// URLパスを /test-run/result1/123-456 に設定
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/test-run/${testResultName}/-1-5`,
			},
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		expect(setResultName).toHaveBeenCalledWith(testResultName);
		expect(setRecipeCommonParam).toHaveBeenCalledWith(testResultName);
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(initTestRunState).toHaveBeenCalledWith(-1, -1);
	});

	test("URLパスのmFovNo/sFovNoが文字列の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		Object.defineProperty(window, "location", {
			value: { pathname: `/test-run/${testResultName}/a-b` },
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: resultName は取得されるが mFovNo/sFovNo は -1 になる
		expect(setResultName).toHaveBeenCalledWith(testResultName);
		expect(setRecipeCommonParam).toHaveBeenCalledWith(testResultName);
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(initTestRunState).toHaveBeenCalledWith(-1, -1);
	});

	test("URLパスのmFovNo/sFovNoが小数の場合", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		Object.defineProperty(window, "location", {
			value: { pathname: `/test-run/${testResultName}/1.5-2.5` },
			writable: true,
		});

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		expect(setResultName).toHaveBeenCalledWith(testResultName);
		expect(setRecipeCommonParam).toHaveBeenCalledWith(testResultName);
		expect(setMfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(setSfovnoForSEMImage).toHaveBeenCalledWith(-1);
		expect(initTestRunState).toHaveBeenCalledWith(-1, -1);
	});

	test("init.currentがtrueの場合はsetImageViewDefectAndDesignが呼ばれない", async () => {
		// Arrange: 1回目のレンダリング（init.current = false）
		const expectedIsDefectInspection = true;
		const expectedHasDesign = true;
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		useDesignTypeSpy.mockReturnValue("Imported");

		// Act: 初回レンダリング
		const { rerender } = render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: 初回レンダリングで呼ばれる
		await waitFor(() => {
			expect(setImageViewDefectAndDesignFn).toHaveBeenCalledWith(
				expectedIsDefectInspection,
				expectedHasDesign,
			);
		});

		// Act: 2回目のレンダリング
		setImageViewDefectAndDesignFn.mockClear();
		rerender(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: 2回目では呼ばれない
		await waitFor(() => {
			expect(setImageViewDefectAndDesignFn).not.toHaveBeenCalled();
		});
	});

	test("designTypeがundefinedの場合はsetImageViewDefectAndDesignが呼ばれない", () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue(undefined);

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		expect(setImageViewDefectAndDesignFn).not.toHaveBeenCalled();
	});

	test('init.currentがfalseで、designTypeが"Imported"の場合はsetImageViewDefectAndDesignが呼ばれる', async () => {
		// Arrange
		const expectedIsDefectInspection = false;
		const expectedHasDesign = false;
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		useDesignTypeSpy.mockReturnValue("Imported");

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		await waitFor(() => {
			expect(setImageViewDefectAndDesignFn).toHaveBeenCalledWith(
				expectedIsDefectInspection,
				expectedHasDesign,
			);
		});
	});

	test('init.currentがfalseで、designTypeが"Custom"の場合はsetImageViewDefectAndDesignが呼ばれる', async () => {
		// Arrange
		const expectedIsDefectInspection = true;
		const expectedHasDesign = false;
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		useDesignTypeSpy.mockReturnValue("Custom");

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert
		await waitFor(() => {
			expect(setImageViewDefectAndDesignFn).toHaveBeenCalledWith(
				expectedIsDefectInspection,
				expectedHasDesign,
			);
		});
	});

	test("setVisibleLeftAreaを動作させた場合", async () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: 初期表示検証
		assertInitialDisplay();

		AllotmentPaneMock.mockClear();

		// Act: iconButtonをモック化しているため、onClick を直接呼ぶ
		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const closeProps = iconButtonCaptured[1] as Record<string, unknown>;
		const closeHandler = closeProps.onClick as (() => void) | undefined;
		closeHandler?.();

		// Assert: Recipe表示エリアが非表示になり、左サイド非表示エリアが表示される
		await waitFor(() => {
			expect(AllotmentPaneMock.mock.calls[0][0]).toMatchObject({
				visible: true,
			});
			expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
				visible: false,
			});
		});

		AllotmentPaneMock.mockClear();

		// Act
		const iconButtonCapturedAfter = iconButton?.getCaptured() ?? [];
		const openProps = iconButtonCapturedAfter[0] as Record<string, unknown>;
		const openHandler = openProps.onClick as (() => void) | undefined;
		openHandler?.();

		// Assert: Recipe表示エリアが再表示され、左サイド非表示エリアが非表示になる
		await waitFor(() => {
			expect(AllotmentPaneMock.mock.calls[0][0]).toMatchObject({
				visible: false,
			});
			expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
				visible: true,
			});
		});
	});

	test("setVisibleRightAreaを動作させた場合", async () => {
		// Arrange
		isDefectInspectionSpy.mockReturnValue(true);
		hasDesignSpy.mockReturnValue(true);
		useDesignTypeSpy.mockReturnValue("Imported");

		// Act
		render(
			<Suspense>
				<TestRun />
			</Suspense>,
		);

		// Assert: 初期表示検証
		assertInitialDisplay();

		AllotmentPaneMock.mockClear();

		// Act: iconButtonをモック化しているため、onClick を直接呼ぶ
		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const closeProps = iconButtonCaptured[2] as Record<string, unknown>;
		const closeHandler = closeProps.onClick as (() => void) | undefined;
		closeHandler?.();

		// Assert: ImageInfo,Defect表示エリアが非表示になり、右サイド非表示エリアが表示される
		await waitFor(() => {
			expect(AllotmentPaneMock.mock.calls[3][0]).toMatchObject({
				visible: false,
			});
			expect(AllotmentPaneMock.mock.calls[5][0]).toMatchObject({
				visible: true,
			});
		});

		AllotmentPaneMock.mockClear();

		// Act
		const iconButtonCapturedAfter = iconButton?.getCaptured() ?? [];
		const openProps = iconButtonCapturedAfter[3] as Record<string, unknown>;
		const openHandler = openProps.onClick as (() => void) | undefined;
		openHandler?.();

		// Assert: ImageInfo,Defect表示エリアが再表示され、右サイド非表示エリアが非表示になる
		await waitFor(() => {
			expect(AllotmentPaneMock.mock.calls[3][0]).toMatchObject({
				visible: true,
			});
			expect(AllotmentPaneMock.mock.calls[5][0]).toMatchObject({
				visible: false,
			});
		});
	});
});
