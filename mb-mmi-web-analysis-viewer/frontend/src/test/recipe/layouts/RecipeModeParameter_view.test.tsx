import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as components_layouts from "~/components/layouts";
import * as area from "~/features/recipe/components/area";

import type { JSXElementConstructor } from "react";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";
import { RecipeModeParameter } from "~/features/recipe/layouts";
import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
} from "~/features/recipe/types";

const useRecipeCommonParamSpy = vi.spyOn(
	useRecipeCommonParam,
	"useRecipeCommonParams",
);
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
const areaListSpy = vi.spyOn(area, "AreaList");
areaListSpy.mockReturnValue(<div>AreaList</div>);
const tabsSpy = vi.spyOn(components_layouts, "Tabs");
tabsSpy.mockImplementation(({ labels, panels }) => {
	return (
		<div>
			Tabs labels=[{labels}] panels=[
			{panels.map(
				(p) =>
					// panelsはモックに置き換えられないため、keyと名称の確認とする
					`key=${p.key} name=${(p.type as JSXElementConstructor<unknown>).name}`,
			)}
			]
		</div>
	);
});

describe("RecipeModeParameter Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	const getLastTabsCall = () => {
		expect(tabsSpy).toHaveBeenCalled();
		const call = tabsSpy.mock.calls[tabsSpy.mock.calls.length - 1][0];
		return call as { labels: string[]; panels: unknown[] };
	};

	test("RecipeModeParameter タブ無し 描画確認", async () => {
		useRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		render(<RecipeModeParameter />);

		const call = getLastTabsCall();
		expect(call.labels).toEqual([]);
		expect(call.panels).toHaveLength(0);
	});

	test("RecipeModeParameter タブ１件 描画確認", async () => {
		const spy = vi.spyOn(useRecipeCommonParam, "useRecipeCommonParams");
		spy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [0],
		});

		render(<RecipeModeParameter />);

		const call = getLastTabsCall();
		// LABELS[0] === 'CORRECTION'
		expect(call.labels).toEqual(["CORRECTION"]);
		const panels1 = call.panels as Array<{ key?: string | number }>;
		expect(panels1).toHaveLength(1);
		expect(panels1.map((p) => Number(p.key))).toEqual([0]);
	});

	test("RecipeModeParameter 全タブ描画確認", async () => {
		const spy = vi.spyOn(useRecipeCommonParam, "useRecipeCommonParams");
		spy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [0, 1, 2, 3],
		});

		render(<RecipeModeParameter />);

		const call = getLastTabsCall();
		expect(call.labels).toEqual([
			"CORRECTION",
			"MATCHING",
			"INSPECTION",
			"ADC",
		]);
		const panelsAll = call.panels as Array<{ key?: string | number }>;
		expect(panelsAll).toHaveLength(4);
		expect(panelsAll.map((p) => Number(p.key))).toEqual([0, 1, 2, 3]);
	});

	test("RecipeModeParameter タブ指定異常確認", async () => {
		const spy = vi.spyOn(useRecipeCommonParam, "useRecipeCommonParams");
		spy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [4],
		});

		render(<RecipeModeParameter />);

		const call = getLastTabsCall();
		expect(call.labels).toEqual([]);
		expect(call.panels).toHaveLength(0);
	});
});
