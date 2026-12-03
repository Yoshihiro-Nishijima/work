import { act, renderHook, waitFor } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { useSetAtom } from "jotai/react";
import { describe, expect, test, vi } from "vitest";
import {
	adcSelector,
	areaNosAtom,
	editAreaNosAtom,
	updateAllADC,
	useSetADCParam,
} from "~/features/recipe/hooks";
import type { ADCParam } from "~/features/recipe/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

describe("ADCParamカスタムフック 確認", () => {
	test("updateAllADCの動作", async () => {
		// areaNosAtomをモック
		const areaNosAtomReadSpy = vi.spyOn(areaNosAtom, "read");
		areaNosAtomReadSpy.mockResolvedValue([0, 1]);

		const { result } = renderHook(
			() => {
				const { setADCParam } = useSetADCParam();
				const setEditAreaNos = useSetAtom(editAreaNosAtom);
				const selectorMap = useAtomValue(adcSelector);
				const setUpdateAllADC = useSetAtom(updateAllADC);
				return {
					setADCParam,
					selectorMap,
					setUpdateAllADC,
					setEditAreaNos,
				};
			},
			{
				wrapper,
			},
		);
		const newParam: ADCParam = {
			enabled: true,
			model: "allModel",
			uploadClasses: [5, 6, 7],
		};
		await act(async () => {
			result.current.setEditAreaNos([0, 1]);
			result.current.setADCParam(newParam);
			await result.current.setUpdateAllADC();
		});
		await waitFor(() => {
			expect(result.current.selectorMap.get(0)).toEqual(newParam);
			expect(result.current.selectorMap.get(1)).toEqual(newParam);
		});
	});
});
