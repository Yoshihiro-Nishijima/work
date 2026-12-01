import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as CommentTextFieldModule from "~/features/recipe/components/common/CommentTextField";
import * as DesignSwitchModule from "~/features/recipe/components/common/DesignSwitch";
import * as DesignTypeSelectModule from "~/features/recipe/components/common/DesignTypeSelect";
import * as JobTypeSelectModule from "~/features/recipe/components/common/JobTypeSelect";
import * as JobTypeTypographyModule from "~/features/recipe/components/common/JobTypeTypography";
import * as NumDefectsTextFieldModule from "~/features/recipe/components/common/NumDefectsTextField";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import * as CustomParamModule from "~/features/recipe/layouts/CustomParam";
import * as ImportedParamModule from "~/features/recipe/layouts/ImportedParam";
import { RecipeCommonParameter } from "~/features/recipe/layouts/RecipeCommonParameter";
import * as UploadParamModule from "~/features/recipe/layouts/UploadParam";

import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
} from "~/features/recipe/types/CommonParam";

// -------------------------------------------------------------
// コンポーネントとフックのモック
// -------------------------------------------------------------
const jobTypeTypographySpy = vi.spyOn(
	JobTypeTypographyModule,
	"JobTypeTypography",
);
jobTypeTypographySpy.mockReturnValue(<div>JobTypeTypography</div>);

const jobTypeSelectSpy = vi.spyOn(JobTypeSelectModule, "JobTypeSelect");
jobTypeSelectSpy.mockReturnValue(<div>JobTypeSelect</div>);

const designSwitchSpy = vi.spyOn(DesignSwitchModule, "DesignSwitch");
designSwitchSpy.mockReturnValue(<div>DesignSwitch</div>);

const commentTextFieldSpy = vi.spyOn(
	CommentTextFieldModule,
	"CommentTextField",
);
commentTextFieldSpy.mockReturnValue(<div>CommentTextField</div>);

const numDefectsTextFieldSpy = vi.spyOn(
	NumDefectsTextFieldModule,
	"NumDefectsTextField",
);
numDefectsTextFieldSpy.mockReturnValue(<div>NumDefectsTextField</div>);

const designTypeSelectSpy = vi.spyOn(
	DesignTypeSelectModule,
	"DesignTypeSelect",
);
designTypeSelectSpy.mockReturnValue(<div>DesignTypeSelect</div>);

const importedParamSpy = vi.spyOn(ImportedParamModule, "ImportedParam");
importedParamSpy.mockReturnValue(<div>ImportedParam</div>);

const customParamSpy = vi.spyOn(CustomParamModule, "CustomParam");
customParamSpy.mockReturnValue(<div>CustomParam</div>);

const uploadParamsSpy = vi.spyOn(UploadParamModule, "UploadParams");
uploadParamsSpy.mockReturnValue(<div>UploadParams</div>);

const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);
const useRecipeCommonParamsSpyDefault = {
	jobType: "Matching" as JobType,
	numDefects: 100,
	designType: "Imported" as DesignType,
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	comment: "comment",
	commonBase: { fileID: "", version: 0, revision: 0, comment: "" },
	jobName: "jobName",
	enableImported: false,
	modeTabIdxes: [0],
	outputDesignBasedDefectCoords: false,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	setOutputDesignBasedDefectCoords: vi.fn(),
};

const useDesignEnabledValueSpy = vi.spyOn(
	useRecipeCommonParams,
	"useDesignEnabledValue",
);
const useDesignUsageSpy = vi.spyOn(useRecipeCommonParams, "useDesignUsage");
const useNoDesignSpy = vi.spyOn(useRecipeCommonParams, "useNoDesign");
const useUploadEnableSpy = vi.spyOn(useRecipeCommonParams, "useUploadEnable");

describe("RecipeCommonParameter", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useRecipeCommonParamsSpy.mockReset();
		useDesignEnabledValueSpy.mockReset();
		useDesignUsageSpy.mockReset();
		useNoDesignSpy.mockReset();
		useUploadEnableSpy.mockReset();
	});

	describe("isTestRun=true の場合", () => {
		test("jobType=Cameraの場合、NumDefectsTextFieldが表示されないこと", () => {
			// Arrange: jobType=Camera, isTestRun=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Camera" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: NumDefectsTextFieldが呼ばれていないことを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(0);
		});

		test("jobType=Trainable D2DBの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=Trainable D2DB, isTestRun=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Trainable D2DB" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=Trainable D2Dの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=Trainable D2D, isTestRun=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Trainable D2D" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=D2Dの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=D2D, isTestRun=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "D2D" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=C2Cの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=C2C, isTestRun=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "C2C" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("noDesign=falseかつenableImported=trueの場合、JobTypeTypographyとImportedParam(isTestRun=true)が表示されること", () => {
			// Arrange: noDesign=false, enableImported=true, jobType=Matching(NumDefects非表示)
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: JobTypeTypographyと1回レンダリングされることを検証
			expect(jobTypeTypographySpy).toHaveBeenCalledTimes(1);

			// Assert: ImportedParamが1回レンダリングされ、isTestRun=trueが渡されることを検証
			expect(importedParamSpy).toHaveBeenCalledTimes(1);
			expect(importedParamSpy).toHaveBeenCalledWith(
				{
					isTestRun: true,
					disabled: undefined,
				},
				{},
			);

			// Assert: CustomParamが呼ばれていないことを検証
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});

		test("noDesign=falseかつenableImported=falseの場合、JobTypeTypographyとCustomParam(isReadonly=true)が表示されること", () => {
			// Arrange: noDesign=false, enableImported=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: JobTypeTypographyが1回レンダリングされることを検証
			expect(jobTypeTypographySpy).toHaveBeenCalledTimes(1);

			// Assert: CustomParamが1回レンダリングされ、isReadonly=trueが渡されることを検証
			expect(customParamSpy).toHaveBeenCalledTimes(1);
			expect(customParamSpy).toHaveBeenCalledWith({ isReadonly: true }, {});

			// Assert: ImportedParamが呼ばれていないことを検証
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
		});

		test("noDesign=trueの場合、JobTypeTypographyのみ表示されParamコンポーネントは表示されないこと", () => {
			// Arrange: noDesign=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(true);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter isTestRun />);

			// Assert: JobTypeTypographyが1回レンダリングされることを検証
			expect(jobTypeTypographySpy).toHaveBeenCalledTimes(1);

			// Assert: Paramコンポーネントが呼ばれていないことを検証
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});
	});

	describe("isTestRun=false の場合", () => {
		test("基本的なコンポーネント(JobTypeSelect, DesignSwitch, CommentTextField)が表示されること", () => {
			// Arrange: 基本設定
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: 基本コンポーネントが1回ずつレンダリングされることを検証
			expect(jobTypeSelectSpy).toHaveBeenCalledTimes(1);
			expect(designSwitchSpy).toHaveBeenCalledTimes(1);
			expect(commentTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("checked=falseの場合、DesignSwitchのchecked=falseであること", () => {
			// Arrange: checked=false, usage=none
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignSwitchのchecked=falseであることを確認
			expect(designSwitchSpy).toHaveBeenCalledWith(
				{
					checked: false,
					hidden: true,
				},
				{},
			);
		});

		test("checked=trueの場合、DesignSwitchのchecked=trueであること", () => {
			// Arrange: checked=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignSwitchのchecked=trueであることを確認
			expect(designSwitchSpy).toHaveBeenCalledWith(
				{
					checked: true,
					hidden: true,
				},
				{},
			);
		});

		test("usage=noneの場合、DesignSwitchのhidden=trueであること", () => {
			// Arrange: usage=none
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignSwitchのhidden=trueであることを確認
			expect(designSwitchSpy).toHaveBeenCalledWith(
				{
					checked: true,
					hidden: true,
				},
				{},
			);
		});

		test("usage=requiredの場合、DesignSwitchのhidden=trueであること", () => {
			// Arrange: usage=required
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignSwitchのhidden=trueであることを確認
			expect(designSwitchSpy).toHaveBeenCalledWith(
				{
					checked: true,
					hidden: true,
				},
				{},
			);
		});

		test("usage=optionalの場合、DesignSwitchのhidden=falseであること", () => {
			// Arrange: usage=optional
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("optional");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignSwitchのhidden=falseであることを確認
			expect(designSwitchSpy).toHaveBeenCalledWith(
				{
					checked: true,
					hidden: false,
				},
				{},
			);
		});

		test("jobType=Matchingの場合、NumDefectsTextFieldが表示されないこと", () => {
			// Arrange: jobType=Matching
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが呼ばれていないことを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(0);
		});

		test("jobType=Cameraの場合、NumDefectsTextFieldが表示されないこと", () => {
			// Arrange: jobType=Camera
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Camera" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが呼ばれていないことを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(0);
		});

		test("jobType=Trainable D2DBの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=Trainable D2DB
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Trainable D2DB" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=Trainable D2Dの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=Trainable D2D
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Trainable D2D" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=D2Dの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=D2D
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "D2D" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("jobType=C2Cの場合、NumDefectsTextFieldが表示されること", () => {
			// Arrange: jobType=C2C
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "C2C" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(false);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: NumDefectsTextFieldが1回レンダリングされることを検証
			expect(numDefectsTextFieldSpy).toHaveBeenCalledTimes(1);
		});

		test("usage=none, enableImported=trueの場合、DesignTypeSelect, ImportedParam, CustomParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=none (displayed=false)
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelect, ImportedParam, CustomParamが呼ばれていないことを検証
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(0);
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});

		test("usage=none, enableImported=falseの場合、DesignTypeSelect, ImportedParam, CustomParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=none (displayed=false)
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("none");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelect, ImportedParam, CustomParamが呼ばれていないことを検証
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(0);
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});

		test("usage=required, enableImported=trueの場合、DesignTypeSelect, ImportedParamコンポーネントが表示され、CustomParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=required (displayed=true), enableImported=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectが表示されdisabled=falseであることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(1);
			expect(designTypeSelectSpy).toHaveBeenCalledWith({ disabled: false }, {});

			// Assert: ImportedParamが表示されることを確認
			expect(importedParamSpy).toHaveBeenCalledTimes(1);

			// Assert: CustomParamは表示されないことを確認
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});

		test("usage=required, enableImported=falseの場合、DesignTypeSelect, CustomParamコンポーネントが表示され、ImportedParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=required (displayed=true), enableImported=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectが表示されることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(1);

			// Assert: CustomParamが表示されることを確認
			expect(customParamSpy).toHaveBeenCalledTimes(1);

			// Assert: ImportedParamは表示されないことを確認
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
		});

		test("usage=optional, enableImported=trueの場合、DesignTypeSelect, ImportedParamコンポーネントが表示され、CustomParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=optional (displayed=true), enableImported=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("optional");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectが表示されることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(1);

			// Assert: ImportedParamが表示されることを確認
			expect(importedParamSpy).toHaveBeenCalledTimes(1);

			// Assert: CustomParamは表示されないことを確認
			expect(customParamSpy).toHaveBeenCalledTimes(0);
		});

		test("usage=optional, enableImported=falseの場合、DesignTypeSelect, CustomParamコンポーネントが表示され、ImportedParamコンポーネントが表示されないこと", () => {
			// Arrange: usage=optional (displayed=true), enableImported=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("optional");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectが表示されることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledTimes(1);

			// Assert: CustomParamが表示されることを確認
			expect(customParamSpy).toHaveBeenCalledTimes(1);

			// Assert: ImportedParamは表示されないことを確認
			expect(importedParamSpy).toHaveBeenCalledTimes(0);
		});

		test("noDesign=trueの場合、DesignTypeSelectとImportedParamのdisabled=trueであること", () => {
			// Arrange: usage=required (displayed=true), noDesign=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(true);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectのdisabled=trueであることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledWith({ disabled: true }, {});

			// Assert: ImportedParamのdisabled=trueであることを確認
			expect(importedParamSpy).toHaveBeenCalledWith(
				{
					disabled: true,
				},
				{},
			);
		});

		test("noDesign=falseの場合、DesignTypeSelectとImportedParamのdisabled=falseであること", () => {
			// Arrange: usage=required (displayed=true), noDesign=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: true,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: DesignTypeSelectのdisabled=falseであることを確認
			expect(designTypeSelectSpy).toHaveBeenCalledWith({ disabled: false }, {});

			// Assert: ImportedParamのdisabled=falseであることを確認
			expect(importedParamSpy).toHaveBeenCalledWith(
				{
					disabled: false,
				},
				{},
			);
		});

		test("noDesign=trueの場合、CustomParamのisReadonly=trueであること", () => {
			// Arrange: enableImported=false, noDesign=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(true);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: CustomParamのisReadonly=trueであることを確認
			expect(customParamSpy).toHaveBeenCalledWith({ isReadonly: true }, {});
		});

		test("noDesign=falseの場合、CustomParamのisReadonly=falseであること", () => {
			// Arrange: enableImported=false, noDesign=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: CustomParamのisReadonly=falseであることを確認
			expect(customParamSpy).toHaveBeenCalledWith({ isReadonly: false }, {});
		});

		test("uploadEnable=trueの場合、UploadParamsが表示されること", () => {
			// Arrange: uploadEnable=true, usage=required
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: UploadParamsが表示されることを確認
			expect(uploadParamsSpy).toHaveBeenCalledTimes(1);
		});

		test("uploadEnable=falseの場合、UploadParamsが表示されないこと", () => {
			// Arrange: uploadEnable=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(false);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: UploadParamsが表示されないことを確認
			expect(uploadParamsSpy).toHaveBeenCalledTimes(0);
		});

		test("noDesign=trueの場合、UploadParamsのisReadonly=trueであること", () => {
			// Arrange: enableImported=false, noDesign=true
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(true);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: UploadParamsのisReadonly=trueであることを確認
			expect(uploadParamsSpy).toHaveBeenCalledWith({ isReadonly: true }, {});
		});

		test("noDesign=falseの場合、UploadParamsのisReadonly=falseであること", () => {
			// Arrange: enableImported=false, noDesign=false
			useRecipeCommonParamsSpy.mockReturnValue({
				...useRecipeCommonParamsSpyDefault,
				enableImported: false,
				jobType: "Matching" as JobType,
			});
			useDesignEnabledValueSpy.mockReturnValue(true);
			useDesignUsageSpy.mockReturnValue("required");
			useNoDesignSpy.mockReturnValue(false);
			useUploadEnableSpy.mockReturnValue(true);

			// Act: コンポーネントを描画
			render(<RecipeCommonParameter />);

			// Assert: UploadParamsのisReadonly=falseであることを確認
			expect(uploadParamsSpy).toHaveBeenCalledWith({ isReadonly: false }, {});
		});
	});
});
