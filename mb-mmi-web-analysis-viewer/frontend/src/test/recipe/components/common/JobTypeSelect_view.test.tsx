import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { JobTypeSelect } from "~/features/recipe/components/common";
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

describe("JobTypeSelect確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const useRecipeCommonParamsSpy = vi.spyOn(
		useRecipeCommonParam,
		"useRecipeCommonParams",
	);

	test("JobTypeSelectのRender確認", async () => {
		useRecipeCommonParamsSpy.mockReturnValue(defaultRecipeCommonParams);

		render(<JobTypeSelect />);
		expect(screen.queryByText("Matching")).not.toBeNull();

		// メニューが見つからないことを確認
		expect(screen.queryByText("Trainable D2DB")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("JobType"));
		// メニューが見つかることを確認
		const options = screen.getAllByRole("option");
		const optionTexts = options.map((opt) => opt.textContent);

		expect(optionTexts).toEqual([
			"Matching",
			"Trainable D2DB",
			"Trainable D2D",
			"D2D",
			"C2C",
			"Camera",
		]);

		expect(useRecipeCommonParamsSpy).toBeCalledTimes(1);
	});
});
