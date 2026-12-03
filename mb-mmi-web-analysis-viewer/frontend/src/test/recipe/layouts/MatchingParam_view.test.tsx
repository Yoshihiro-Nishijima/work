import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { JobType } from "~/features/recipe/types";

import * as matching from "~/features/recipe/components/matching";
import * as useNoDesign from "~/features/recipe/hooks/useRecipeCommonParam";
import * as useRecipeCommonParams from "~/features/recipe/hooks/useRecipeCommonParam";
import { MatchingParam } from "~/features/recipe/layouts/MatchingParam";

// -------------------------------------------------------------
// コンポーネントとフックのモック
// -------------------------------------------------------------
const useNoDesignSpy = vi.spyOn(useNoDesign, "useNoDesign");

const layerTypeSelectSpy = vi.spyOn(matching, "LayerTypeSelect");
layerTypeSelectSpy.mockReturnValue(<div>LayerTypeSelect</div>);

const searchAreaSpy = vi.spyOn(matching, "SearchArea");
searchAreaSpy.mockReturnValue(<div>SearchArea</div>);

const matchingAreaSelectSpy = vi.spyOn(matching, "MatchingAreaSelect");
matchingAreaSelectSpy.mockReturnValue(<div>MatchingAreaSelect</div>);

const matchingMethodSelectSpy = vi.spyOn(matching, "MatchingMethodSelect");
matchingMethodSelectSpy.mockReturnValue(<div>MatchingMethodSelect</div>);

const erosionMitigationSelectSpy = vi.spyOn(
	matching,
	"ErosionMitigationSelect",
);
erosionMitigationSelectSpy.mockReturnValue(<div>ErosionMitigationSelect</div>);

const alignmentModeSelectSpy = vi.spyOn(matching, "AlignmentModeSelect");
alignmentModeSelectSpy.mockReturnValue(<div>AlignmentModeSelect</div>);

const reductionRatioSelectSpy = vi.spyOn(matching, "ReductionRatioSelect");
reductionRatioSelectSpy.mockReturnValue(<div>ReductionRatioSelect</div>);

const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParams,
	"useRecipeCommonParams",
);
const defaultRecipeCommonParams = {
	jobType: "Camera" as JobType,
	numDefects: 0,
	designType: undefined,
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
};

describe("MatchingParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("designType=Importedかつdisabled=falseの場合、LayerTypeSelectが表示され全コンポーネントのdisabledがfalseであること", () => {
		// Arrange: designType=Imported, useNoDesign=false
		useNoDesignSpy.mockReturnValue(false);
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: "Imported",
		});

		// Act: コンポーネントを描画
		render(<MatchingParam />);

		// Assert: 全てのコンポーネントが1回ずつレンダリングされることを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledTimes(1);
		expect(searchAreaSpy).toHaveBeenCalledTimes(1);
		expect(matchingAreaSelectSpy).toHaveBeenCalledTimes(1);
		expect(matchingMethodSelectSpy).toHaveBeenCalledTimes(1);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledTimes(1);
		expect(alignmentModeSelectSpy).toHaveBeenCalledTimes(1);
		expect(reductionRatioSelectSpy).toHaveBeenCalledTimes(1);

		// Assert: LayerTypeSelectに正しいプロパティが渡されることを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledWith({ disabled: false }, {});

		// Assert: SearchAreaに正しいプロパティが渡されることを検証
		expect(searchAreaSpy).toHaveBeenCalledWith({ disabled: false }, {});

		// Assert: MatchingAreaSelectに正しいプロパティが渡されることを検証
		expect(matchingAreaSelectSpy).toHaveBeenCalledWith({ disabled: false }, {});

		// Assert: MatchingMethodSelectに正しいプロパティが渡されることを検証
		expect(matchingMethodSelectSpy).toHaveBeenCalledWith(
			{ disabled: false },
			{},
		);

		// Assert: ErosionMitigationSelectに正しいプロパティが渡されることを検証
		expect(erosionMitigationSelectSpy).toHaveBeenCalledWith(
			{ disabled: false },
			{},
		);

		// Assert: AlignmentModeSelectに正しいプロパティが渡されることを検証
		expect(alignmentModeSelectSpy).toHaveBeenCalledWith(
			{ disabled: false },
			{},
		);

		// Assert: ReductionRatioSelectに正しいプロパティが渡されることを検証
		expect(reductionRatioSelectSpy).toHaveBeenCalledWith(
			{ disabled: false },
			{},
		);
	});

	test("designType=Importedかつdisabled=trueの場合、LayerTypeSelectが表示され全コンポーネントのdisabledがtrueであること", () => {
		// Arrange: designType=Imported, useNoDesign=true
		useNoDesignSpy.mockReturnValue(true);
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: "Imported",
		});

		// Act: コンポーネントを描画
		render(<MatchingParam />);

		// Assert: 全てのコンポーネントが1回ずつレンダリングされることを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledTimes(1);
		expect(searchAreaSpy).toHaveBeenCalledTimes(1);
		expect(matchingAreaSelectSpy).toHaveBeenCalledTimes(1);
		expect(matchingMethodSelectSpy).toHaveBeenCalledTimes(1);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledTimes(1);
		expect(alignmentModeSelectSpy).toHaveBeenCalledTimes(1);
		expect(reductionRatioSelectSpy).toHaveBeenCalledTimes(1);

		// Assert: 各コンポーネントのdisabledがtrueであることを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledWith({ disabled: true }, {});
		expect(searchAreaSpy).toHaveBeenCalledWith({ disabled: true }, {});
		expect(matchingAreaSelectSpy).toHaveBeenCalledWith({ disabled: true }, {});
		expect(matchingMethodSelectSpy).toHaveBeenCalledWith(
			{
				disabled: true,
			},
			{},
		);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledWith(
			{
				disabled: true,
			},
			{},
		);
		expect(alignmentModeSelectSpy).toHaveBeenCalledWith({ disabled: true }, {});
		expect(reductionRatioSelectSpy).toHaveBeenCalledWith(
			{
				disabled: true,
			},
			{},
		);
	});

	test("designType=Customの場合、LayerTypeSelectが非表示で他のコンポーネントが表示されること", () => {
		// Arrange: designType=Custom, useNoDesign=false
		useNoDesignSpy.mockReturnValue(false);
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: "Custom",
		});

		// Act: コンポーネントを描画
		render(<MatchingParam />);

		// Assert: LayerTypeSelectが呼ばれていないことを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledTimes(0);

		// Assert: 他のコンポーネントが1回ずつレンダリングされることを検証
		expect(searchAreaSpy).toHaveBeenCalledTimes(1);
		expect(matchingAreaSelectSpy).toHaveBeenCalledTimes(1);
		expect(matchingMethodSelectSpy).toHaveBeenCalledTimes(1);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledTimes(1);
		expect(alignmentModeSelectSpy).toHaveBeenCalledTimes(1);
		expect(reductionRatioSelectSpy).toHaveBeenCalledTimes(1);

		// Assert: 他のコンポーネントのdisabledがfalseであることを検証
		expect(matchingAreaSelectSpy).toHaveBeenCalledWith({ disabled: false }, {});
		expect(matchingMethodSelectSpy).toHaveBeenCalledWith(
			{
				disabled: false,
			},
			{},
		);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledWith(
			{
				disabled: false,
			},
			{},
		);
		expect(alignmentModeSelectSpy).toHaveBeenCalledWith(
			{
				disabled: false,
			},
			{},
		);
		expect(reductionRatioSelectSpy).toHaveBeenCalledWith(
			{
				disabled: false,
			},
			{},
		);
	});

	test("useNoDesignとuseRecipeCommonParamsが呼ばれることを検証", () => {
		// Arrange: セットアップ
		useNoDesignSpy.mockReturnValue(false);
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: "Imported",
		});

		// Act: コンポーネントを描画
		render(<MatchingParam />);

		// Assert: useNoDesignが呼ばれることを検証
		expect(useNoDesignSpy).toHaveBeenCalledTimes(1);

		// Assert: useRecipeCommonParamsが呼ばれることを検証
		expect(useRecipeCommonParamsSpy).toHaveBeenCalledTimes(1);
	});

	test("designType=undefinedの場合、LayerTypeSelectが非表示であること", () => {
		// Arrange: designType=undefined
		useNoDesignSpy.mockReturnValue(false);
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: undefined,
		});

		// Act: コンポーネントを描画
		render(<MatchingParam />);

		// Assert: LayerTypeSelectが呼ばれていないことを検証
		expect(layerTypeSelectSpy).toHaveBeenCalledTimes(0);

		// Assert: 他のコンポーネントが1回ずつレンダリングされることを検証
		expect(searchAreaSpy).toHaveBeenCalledTimes(1);
		expect(matchingAreaSelectSpy).toHaveBeenCalledTimes(1);
		expect(matchingMethodSelectSpy).toHaveBeenCalledTimes(1);
		expect(erosionMitigationSelectSpy).toHaveBeenCalledTimes(1);
		expect(alignmentModeSelectSpy).toHaveBeenCalledTimes(1);
		expect(reductionRatioSelectSpy).toHaveBeenCalledTimes(1);
	});
});
