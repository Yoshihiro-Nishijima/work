import { ky } from "lib/ky";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	getDefectClassCounts,
	type DefectClassCount,
	type DefectClassCountsQuery,
} from "~/features/defect-list/api/getDefectClassCounts";
import type { Filter } from "~/features/job-manager-info/types";

const counts: DefectClassCount[] = [
	{ defectClass: 1, count: 4 },
	{ defectClass: 3, count: 2 },
];

const mockGetDefectClassCounts = () =>
	vi.spyOn(ky, "get").mockReturnValue({
		json: () => Promise.resolve(counts),
	} as unknown as ReturnType<typeof ky.get>);

describe("getDefectClassCounts", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("必須Chip条件とtyped responseを受け取る", async () => {
		const getSpy = mockGetDefectClassCounts();
		const query: DefectClassCountsQuery = {
			resultName: "result",
			chipX: 1,
			chipY: 2,
		};
		const controller = new AbortController();

		const result = await getDefectClassCounts(query, controller.signal);

		expect(result).toEqual(counts);
		expect(getSpy).toHaveBeenCalledWith(
			"results/result/defect-class-counts",
			expect.objectContaining({ signal: controller.signal }),
		);
		const options = getSpy.mock.calls[0][1] as {
			searchParams: URLSearchParams;
		};
		expect(options.searchParams.get("chipX")).toBe("1");
		expect(options.searchParams.get("chipY")).toBe("2");
		expect(options.searchParams.has("mFOVno")).toBe(false);
		expect(options.searchParams.has("sFOVno")).toBe(false);
		expect(options.searchParams.has("filter")).toBe(false);
	});

	test("mFOV・sFOV条件と通常FILTERSのAND/ORを別々に送る", async () => {
		const getSpy = mockGetDefectClassCounts();
		const filter: Filter = {
			items: [
				{ field: "width", operator: ">", value: 50 },
				{ field: "height", operator: ">", value: 100 },
			],
			logicOperator: "or",
		};
		const query: DefectClassCountsQuery = {
			resultName: "result",
			chipX: 1,
			chipY: 2,
			mFOVno: 3,
			sFOVno: 4,
			filter,
		};
		const controller = new AbortController();

		await getDefectClassCounts(query, controller.signal);

		const options = getSpy.mock.calls[0][1] as {
			searchParams: URLSearchParams;
		};
		expect(options.searchParams.get("mFOVno")).toBe("3");
		expect(options.searchParams.get("sFOVno")).toBe("4");
		expect(JSON.parse(options.searchParams.get("filter") ?? "null")).toEqual(
			filter,
		);
	});
});
