import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useModel } from "~/features/misc/hooks/useModel";

describe("useModel", () => {
	afterEach(() => {
		cleanup();
	});

	test("useModel model初期値確認", () => {
		const { result } = renderHook(() => useModel(), {
			wrapper,
		});

		expect(result.current.model).toEqual("");
	});

	test("useModel modelに値をセットする", async () => {
		const expectModel = "test";
		const { result } = renderHook(() => useModel(), {
			wrapper,
		});

		act(() => {
			result.current.setModel(expectModel);
		});

		expect(result.current.model).toEqual(expectModel);
	});
});
