import { cleanup, renderHook, waitFor } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import { useADCModels } from "~/features/recipe/hooks";

import { ky } from "~/lib/ky";

// モックデータ
const models = ["modelA", "modelB"];
const getSpy = vi.spyOn(ky, "get");

describe("useADCModels 確認", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});
	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("取得成功", async () => {
		const jsonMock = vi.fn(() => Promise.resolve(models));
		// biome-ignore lint/suspicious/noExplicitAny: <explanation>
		getSpy.mockReturnValue({ json: jsonMock } as any);

		const { result } = renderHook(() => useADCModels());

		await waitFor(() => {
			expect(result.current.adcModels).toEqual(models);
			expect(getSpy).toBeCalledTimes(1);
			expect(getSpy).toBeCalledWith("models/adc", expect.any(Object));
		});
	});

	test("取得失敗", async () => {
		getSpy.mockRejectedValue(new Error("error"));
		const { result } = renderHook(() => useADCModels());

		await waitFor(() => {
			expect(result.current.adcModels).toEqual([]);
			expect(getSpy).toBeCalledTimes(1);
			expect(getSpy).toBeCalledWith("models/adc", expect.any(Object));
		});
	});
});
