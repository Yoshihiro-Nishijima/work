import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { CommentTextField } from "~/features/recipe/components/common";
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

describe("CommentTextField確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("CommentTextField 描画確認", async () => {
		const useRecipeCommonParamsSpy = vi.spyOn(
			useRecipeCommonParam,
			"useRecipeCommonParams",
		);
		const actualComment = "comment test";
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			comment: actualComment,
		});

		render(<CommentTextField />);

		expect(screen.queryByDisplayValue(actualComment)).not.toBeNull();
		expect(useRecipeCommonParamsSpy).toBeCalledTimes(1);
	});

	test("CommentTextField comment入力(正常)確認", async () => {
		const useRecipeCommonParamsSpy = vi.spyOn(
			useRecipeCommonParam,
			"useRecipeCommonParams",
		);
		const setComment = vi.fn();
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			setComment,
		});

		render(<CommentTextField />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "world" },
		});

		expect(setComment).toBeCalledWith("world");
	});

	test("CommentTextField comment入力(異常)確認", async () => {
		const useRecipeCommonParamsSpy = vi.spyOn(
			useRecipeCommonParam,
			"useRecipeCommonParams",
		);
		const setComment = vi.fn();
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			setComment,
		});

		render(<CommentTextField />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "@" },
		});

		expect(setComment).toBeCalledWith("@");
		expect(screen.queryByText("Is in the wrong format")).not.toBeNull();
	});
});
