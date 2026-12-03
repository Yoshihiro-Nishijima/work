import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DesignTypeSelect } from "~/features/recipe/components/common";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
} from "~/features/recipe/types";

const defaultRecipeCommonParams = {
	commonBase: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	} satisfies RecipeBase,
	jobType: "Matching" as JobType,
	numDefects: 100,
	designType: "Imported" as DesignType,
	comment: "",
	jobName: "",
	enableDesignType: true,
	enableImported: true,
	modeTabIdxes: [],
	enableLayerID: true,
	enableCorrectionMag: true,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	outputDesignBasedDefectCoords: false,
	setOutputDesignBasedDefectCoords: vi.fn(),
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
};

const useRecipeCommonParamssSpy = vi.spyOn(
	useRecipeCommonParam,
	"useRecipeCommonParams",
);

describe("DesignTypeSelect確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("DesignTypeSelectのRender確認(disabled=false designType='Imported')", async () => {
		useRecipeCommonParamssSpy.mockReturnValue(defaultRecipeCommonParams);

		render(<DesignTypeSelect />);
		expect(screen.getByRole("button").getAttribute("aria-disabled")).toEqual(
			null,
		);
		// メニューが見つからないことを確認
		expect(screen.queryByText("Custom")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("DesignType"));
		// メニューが見つかることを確認
		const options = screen.getAllByRole("option");
		const optionTexts = options.map((opt) => opt.textContent);
		expect(optionTexts).toEqual(["Imported", "Custom"]);

		expect(useRecipeCommonParamssSpy).toBeCalledTimes(1);
	});

	test("DesignTypeSelectのRender確認(disabled=true designType='Imported'))", async () => {
		useRecipeCommonParamssSpy.mockReturnValue(defaultRecipeCommonParams);

		render(<DesignTypeSelect disabled />);
		
		expect(screen.getByRole("button").getAttribute("aria-disabled")).toEqual(
			"true",
		);
		// メニューが見つからないことを確認
		expect(screen.queryByText("Custom")).toBeNull();
	});

	test("DesignTypeSelectのRender確認(disabled=false designType=undefined))", async () => {
		useRecipeCommonParamssSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: undefined,
		});

		render(<DesignTypeSelect />);
		// メニューが見つからないことを確認
		expect(screen.queryByText("Custom")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("DesignType"));
		// メニューが見つかることを確認
		const options = screen.getAllByRole("option");
		const optionTexts = options.map((opt) => opt.textContent);
		expect(optionTexts).toEqual(["Imported", "Custom"]);

		expect(useRecipeCommonParamssSpy).toBeCalledTimes(1);
	});

	test("DesignTypeSelectのRender確認(disabled=false designType='Custom'))", async () => {
		useRecipeCommonParamssSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			designType: "Custom",
		});

		render(<DesignTypeSelect />);
		// メニューが見つからないことを確認
		expect(screen.queryByText("Imported")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("DesignType"));
		// メニューが見つかることを確認
		const options = screen.getAllByRole("option");
		const optionTexts = options.map((opt) => opt.textContent);
		expect(optionTexts).toEqual(["Imported", "Custom"]);

		expect(useRecipeCommonParamssSpy).toBeCalledTimes(1);
	});
});
