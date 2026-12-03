import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import * as useADCParam from "~/features/recipe/hooks/useADCParam";
import { useCopyAllParam } from "~/features/recipe/hooks/useCopyAllParam";
import * as useCorrectionParam from "~/features/recipe/hooks/useCorrectionParam";
import * as useInspectionParam from "~/features/recipe/hooks/useInspectionParam";
import * as useMatchingParam from "~/features/recipe/hooks/useMatchingParam";
import { editAreaNosAtom } from "~/features/recipe/hooks/useRecipeModeParam";

describe("useCopyAllParamのテスト", () => {
	test("copyAllParamsの動作", async () => {
		const { result } = renderHook(() => useCopyAllParam(), {});
		const setCorrectionParamSpy = vi.spyOn(
			useCorrectionParam.updateAllCorrection,
			"write",
		);
		const setInspectionParamSpy = vi.spyOn(
			useInspectionParam.updateAllInspection,
			"write",
		);
		const setADCParamSpy = vi.spyOn(useADCParam.updateAllADC, "write");
		const setMatchingParamSpy = vi.spyOn(
			useMatchingParam.updateAllMatching,
			"write",
		);
		const setEditAreaNosSpy = vi.spyOn(editAreaNosAtom, "write");

		await act(async () => {
			await result.current.copyAllParams();
		});
		await waitFor(() => {
			expect(setCorrectionParamSpy).toBeCalledTimes(1);
			expect(setInspectionParamSpy).toBeCalledTimes(1);
			expect(setADCParamSpy).toBeCalledTimes(1);
			expect(setMatchingParamSpy).toBeCalledTimes(1);
			expect(setEditAreaNosSpy).toBeCalledTimes(1);
		});
	});
});
