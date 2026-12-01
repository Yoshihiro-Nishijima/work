import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
} from "~/features/recipe/types";

import * as listBoxModule from "~/components/elements/ListBox";
import * as layoutsModule from "~/components/layouts";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useUploadServers from "~/features/recipe/hooks/useUploadServers";
import { UploadParams } from "~/features/recipe/layouts/UploadParam";
import * as checkboxFieldSetModule from "~/features/training-param-setting/components/CheckboxFieldSet";

// -------------------------------------------------------------
// コンポーネントとフックのモック
// -------------------------------------------------------------
interface CheckboxFieldSetProps {
	checked?: boolean;
	setChecked?: (checked: boolean) => void;
	label?: string;
	children: React.ReactNode;
}

const fieldsetSpy = vi.spyOn(layoutsModule, "Fieldset");
fieldsetSpy.mockImplementation((props) => (
	<div>
		Fieldset
		{props.children}
	</div>
));

const listBoxSpy = vi.spyOn(listBoxModule, "ListBox");
listBoxSpy.mockReturnValue(<div>ListBox</div>);

const checkboxFieldSetSpy = vi.spyOn(
	checkboxFieldSetModule,
	"CheckboxFieldSet",
);
checkboxFieldSetSpy.mockImplementation((props) => (
	<div>
		CheckboxFieldSet
		{props.children}
	</div>
));

const mockSetUploadParam0 = vi.fn();
const mockSetUploadParam1 = vi.fn();
const mockSetOutputDesignBasedDefectCoords = vi.fn();
const testRecipeCommonParam = {
	commonBase: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	} satisfies RecipeBase,
	jobType: "Trainable D2DB" as JobType,
	numDefects: 100,
	designType: "Imported" as DesignType,
	comment: "testComment",
	jobName: "",
	enableDesignType: true,
	enableImported: true,
	modeTabIdxes: [],
	enableLayerID: true,
	enableCorrectionMag: false,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	setRecipeCommonParam: vi.fn(),
	outputDesignBasedDefectCoords: false,
	setOutputDesignBasedDefectCoords: vi.fn(),
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	mockSetUploadParam0,
	mockSetUploadParam1,
};

const useRecipeCommonParamSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);

const mockFetchUploadServers = vi.fn();
const useUploadServersSpy = vi.spyOn(useUploadServers, "useUploadServers");

describe("UploadParams", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useRecipeCommonParamSpy.mockReset();
		useUploadServersSpy.mockReset();
	});

	// ===== UploadParams =====
	test("[UploadParams] Fieldsetが正しいプロパティで表示されること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: Fieldsetが1回レンダリングされ、legend="Upload"が渡されることを検証
		expect(fieldsetSpy).toHaveBeenCalledTimes(1);
		expect(fieldsetSpy).toHaveBeenCalledWith(
			expect.objectContaining({ legend: "Upload" }),
			{},
		);
	});

	test("[UploadParams] CheckboxFieldSetとFormControlLabelが正しく表示されること", () => {
		// Arrange: uploadServersを空配列に設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: [],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: CheckboxFieldSetが2つ表示されることを確認
		expect(checkboxFieldSetSpy).toHaveBeenCalledTimes(2);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				checked: false,
				label: "Upload 1",
			}),
			{},
		);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				checked: false,
				label: "Upload 2",
			}),
			{},
		);

		// Assert: FormControlLabel(Defect images, µm marker)が表示され、disabled=trueであることを確認
		const defectImagesCheckboxes = screen.getAllByRole("checkbox", {
			name: "Defect images",
		});
		const umMarkerCheckboxes = screen.getAllByRole("checkbox", {
			name: "µm marker",
		});

		expect(defectImagesCheckboxes).toHaveLength(2);
		expect(umMarkerCheckboxes).toHaveLength(2);

		// Upload 1のFormControlLabelがdisabled状態であることを確認
		expect(defectImagesCheckboxes[0]).toHaveProperty("disabled", true);
		expect(umMarkerCheckboxes[0]).toHaveProperty("disabled", true);

		// Upload 2のFormControlLabelがdisabled状態であることを確認
		expect(defectImagesCheckboxes[1]).toHaveProperty("disabled", true);
		expect(umMarkerCheckboxes[1]).toHaveProperty("disabled", true);
	});

	test("[UploadParams] useRecipeCommonParamsとuseUploadServersが呼ばれることを検証", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: フックが呼ばれることを確認
		expect(useRecipeCommonParamSpy).toHaveBeenCalledTimes(1);
		expect(useUploadServersSpy).toHaveBeenCalledTimes(2); // UploadDestinationが2つ
	});

	// ===== UploadDestination =====
	test("[UploadDestination] enabled=trueの場合、CheckboxFieldSet、ListBox、FormControlLabelが正しく表示されること", () => {
		// Arrange: uploadParam0.enabled=true
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: { ...DefaultUploadParam(), enabled: true },
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: Upload 1のCheckboxFieldSetがchecked=trueであることを確認
		expect(checkboxFieldSetSpy).toHaveBeenCalledTimes(2);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				checked: true,
				label: "Upload 1",
			}),
			{},
		);

		// Assert: Upload 1のListBoxがisReadonly=falseであることを確認
		expect(listBoxSpy).toHaveBeenCalledTimes(2);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				isReadonly: false,
			}),
			{},
		);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				isReadonly: true,
			}),
			{},
		);

		// Assert: Upload 1のFormControlLabelがdisabled=falseであることを確認
		const defectImagesCheckboxes = screen.getAllByRole("checkbox", {
			name: "Defect images",
		});
		const umMarkerCheckboxes = screen.getAllByRole("checkbox", {
			name: "µm marker",
		});

		expect(defectImagesCheckboxes).toHaveLength(2);
		expect(umMarkerCheckboxes).toHaveLength(2);

		// Upload 1のFormControlLabelが有効であることを確認
		expect(defectImagesCheckboxes[0]).toHaveProperty("disabled", false);
		expect(umMarkerCheckboxes[0]).toHaveProperty("disabled", false);
	});

	test("[UploadDestination] enabled=falseの場合、CheckboxFieldSet、ListBox、FormControlLabelが正しく表示されること", () => {
		// Arrange: uploadParam0.enabled=false
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: { ...DefaultUploadParam(), enabled: false },
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: Upload 1のCheckboxFieldSetがchecked=falseであることを確認
		expect(checkboxFieldSetSpy).toHaveBeenCalledTimes(2);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				checked: false,
				label: "Upload 1",
			}),
			{},
		);

		// Assert: Upload 1のListBoxがisReadonly=trueであることを確認
		expect(listBoxSpy).toHaveBeenCalledTimes(2);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				isReadonly: true,
			}),
			{},
		);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				isReadonly: true,
			}),
			{},
		);

		// Assert: Upload 1のFormControlLabelがdisabled=trueであることを確認
		const defectImagesCheckboxes = screen.getAllByRole("checkbox", {
			name: "Defect images",
		});
		const umMarkerCheckboxes = screen.getAllByRole("checkbox", {
			name: "µm marker",
		});

		expect(defectImagesCheckboxes).toHaveLength(2);
		expect(umMarkerCheckboxes).toHaveLength(2);

		// Upload 1のFormControlLabelが無効であることを確認
		expect(defectImagesCheckboxes[0]).toHaveProperty("disabled", true);
		expect(umMarkerCheckboxes[0]).toHaveProperty("disabled", true);
	});

	test("[UploadDestination] CheckboxFieldSetのlabelが正しく渡されること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: CheckboxFieldSetのlabelが正しく渡されることを確認
		expect(checkboxFieldSetSpy).toHaveBeenCalledTimes(2);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				label: "Upload 1",
			}),
			{},
		);
		expect(checkboxFieldSetSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				label: "Upload 2",
			}),
			{},
		);
	});

	test("[UploadDestination] Upload 1のCheckboxFieldSetをクリックすると、setUploadParam0が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 1のCheckboxFieldSetのsetCheckedを取得して呼び出す
		const setChecked = (
			checkboxFieldSetSpy.mock.calls[0][0] as CheckboxFieldSetProps
		)?.setChecked;
		expect(setChecked).toBeTruthy();
		setChecked?.(true);

		// Assert: setUploadParam0が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam0).toHaveBeenCalledWith({
			enabled: true,
			server: "",
			defectImages: false,
			umMarker: false,
		});
	});

	test("[UploadDestination] Upload 2のCheckboxFieldSetをクリックすると、setUploadParam1が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 2のCheckboxFieldSetのsetCheckedを取得して呼び出す
		const setChecked = (
			checkboxFieldSetSpy.mock.calls[1][0] as CheckboxFieldSetProps
		)?.setChecked;
		expect(setChecked).toBeTruthy();
		setChecked?.(true);

		// Assert: setUploadParam1が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam1).toHaveBeenCalledWith({
			enabled: true,
			server: "",
			defectImages: false,
			umMarker: false,
		});
	});

	test("[UploadDestination] server='testServer1'の場合、ListBoxのtextに値が渡されること", () => {
		// Arrange: uploadParam0.server="testServer1"
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: { ...DefaultUploadParam(), server: "testServer1" },
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: Upload 1のListBoxにserver値が渡されることを確認
		expect(listBoxSpy).toHaveBeenCalledTimes(2);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				text: "testServer1",
			}),
			{},
		);
	});

	test("[UploadDestination] enabled=false, uploadServers=['testServer1', 'testServer2']の場合、ListBoxのselectOptionsに値が渡されること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: ListBoxのselectOptionsに値が渡されることを確認
		expect(listBoxSpy).toHaveBeenCalledTimes(2);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				selectOptions: ["testServer1", "testServer2"],
			}),
			{},
		);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				selectOptions: ["testServer1", "testServer2"],
			}),
			{},
		);
	});

	test("[UploadDestination] uploadServersが1件の場合、ListBoxのselectOptionsに1件が渡されること", () => {
		// Arrange: uploadServersを1件に設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: ListBoxのselectOptionsに1件が渡されることを確認
		expect(listBoxSpy).toHaveBeenCalledTimes(2);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				selectOptions: ["testServer1"],
			}),
			{},
		);
		expect(listBoxSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				selectOptions: ["testServer1"],
			}),
			{},
		);
	});

	test("[UploadDestination] Upload 1のDefect imagesのCheckboxをクリックすると、setUploadParam0が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 1のDefect imagesをクリック
		const checkboxDefectImages = screen.getAllByRole("checkbox", {
			name: "Defect images",
		});
		fireEvent.click(checkboxDefectImages[0]);

		// Assert: setUploadParam0が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam0).toHaveBeenCalledWith({
			enabled: false,
			server: "",
			defectImages: true,
			umMarker: false,
		});
	});

	test("[UploadDestination] Upload 1のµm markerのCheckboxをクリックすると、setUploadParam0が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 1のµm markerをクリック
		const checkboxUmMarker = screen.getAllByRole("checkbox", {
			name: "µm marker",
		});
		fireEvent.click(checkboxUmMarker[0]);

		// Assert: setUploadParam0が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam0).toHaveBeenCalledWith({
			enabled: false,
			server: "",
			defectImages: false,
			umMarker: true,
		});
	});

	test("[UploadDestination] Upload 2のDefect imagesのCheckboxをクリックすると、setUploadParam1が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 2のDefect imagesをクリック
		const checkboxDefectImages = screen.getAllByRole("checkbox", {
			name: "Defect images",
		});
		fireEvent.click(checkboxDefectImages[1]);

		// Assert: setUploadParam1が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam1).toHaveBeenCalledWith({
			enabled: false,
			server: "",
			defectImages: true,
			umMarker: false,
		});
	});

	test("[UploadDestination] Upload 2のµm markerのCheckboxをクリックすると、setUploadParam1が呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);

		// Act: Upload 2のµm markerをクリック
		const checkboxUmMarker = screen.getAllByRole("checkbox", {
			name: "µm marker",
		});
		fireEvent.click(checkboxUmMarker[1]);

		// Assert: setUploadParam1が正しい引数で呼ばれることを確認
		expect(mockSetUploadParam1).toHaveBeenCalledWith({
			enabled: false,
			server: "",
			defectImages: false,
			umMarker: true,
		});
	});

	// ===== SwitchOutputDesignBasedDefectCoords =====
	test("[SwitchOutputDesignBasedDefectCoords] isReadonly=falseの場合、SwitchがDisabledでないこと", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: Switchが有効であることを確認
		const switchOutput = screen.queryByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});
		expect(switchOutput).toBeTruthy();
		const formControl = switchOutput?.closest(".MuiFormControlLabel-root");
		expect(formControl?.classList.contains("Mui-disabled")).toBe(false);
	});

	test("[SwitchOutputDesignBasedDefectCoords] isReadonly=trueの場合、SwitchがDisabledであること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams isReadonly />);

		// Assert: Switchが無効化されていることを確認
		const switchOutput = screen.queryByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});
		expect(switchOutput).toBeTruthy();
		const formControl = switchOutput?.closest(".MuiFormControlLabel-root");
		expect(formControl?.classList.contains("Mui-disabled")).toBe(true);
	});

	test("[SwitchOutputDesignBasedDefectCoords] outputDesignBasedDefectCoords=falseの場合、SwitchがOFF状態であること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: SwitchがOFF状態であることを確認
		const switchOutput = screen.getByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});
		expect(switchOutput).toHaveProperty("checked", false);
	});

	test("[SwitchOutputDesignBasedDefectCoords] outputDesignBasedDefectCoords=trueの場合、SwitchがON状態であること", () => {
		// Arrange: outputDesignBasedDefectCoords=true
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: true,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams />);

		// Assert: SwitchがON状態であることを確認
		const switchOutput = screen.getByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});
		expect(switchOutput).toHaveProperty("checked", true);
	});

	test("[SwitchOutputDesignBasedDefectCoords] Switchをクリックすると、setOutputDesignBasedDefectCoordsが呼ばれること", () => {
		// Arrange: 基本設定
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: false,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});
		render(<UploadParams />);
		const switchOutput = screen.getByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});

		// Act: Switchをクリック
		fireEvent.click(switchOutput);

		// Assert: setOutputDesignBasedDefectCoordsが正しい引数で呼ばれることを確認
		expect(mockSetOutputDesignBasedDefectCoords).toHaveBeenCalledWith(true);
	});

	test("[SwitchOutputDesignBasedDefectCoords] outputDesignBasedDefectCoords=trueかつisReadonly=trueの場合、SwitchがON状態かつDisabledであること", () => {
		// Arrange: outputDesignBasedDefectCoords=true, isReadonly=true
		useRecipeCommonParamSpy.mockReturnValue({
			...testRecipeCommonParam,
			uploadParam0: DefaultUploadParam(),
			setUploadParam0: mockSetUploadParam0,
			uploadParam1: DefaultUploadParam(),
			setUploadParam1: mockSetUploadParam1,
			outputDesignBasedDefectCoords: true,
			setOutputDesignBasedDefectCoords: mockSetOutputDesignBasedDefectCoords,
		});
		useUploadServersSpy.mockReturnValue({
			uploadServers: ["testServer1", "testServer2"],
			fetchUploadServers: mockFetchUploadServers,
		});

		// Act: コンポーネントを描画
		render(<UploadParams isReadonly />);

		// Assert: SwitchがON状態であることを確認
		const switchOutput = screen.getByRole("checkbox", {
			name: "Output design-based defect coordinates",
		});
		expect(switchOutput).toHaveProperty("checked", true);

		// Assert: Switchが無効化されていることを確認
		const formControl = switchOutput.closest(".MuiFormControlLabel-root");
		expect(formControl?.classList.contains("Mui-disabled")).toBe(true);
	});
});
