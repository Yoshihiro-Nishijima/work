import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { showSEMType } from "~/features/misc/hooks/useImageViewProp";
import * as getReferenceOffset from "~/features/s-fov-image/api/getReferenceOffset";
import { useReferenceOffset } from "~/features/s-fov-image/hooks/useReferenceOffset";

const resultName = "resultName";
const mfovNo = 1;
const sfovNo = 2;
const semType: showSEMType = "ref1";

const controller = new AbortController();
const param = {
	resultName,
	mfovNo,
	sfovNo,
	refType: semType,
};
const getReferenceOffsetSpy = vi.spyOn(
	getReferenceOffset,
	"getReferenceOffset",
);

describe("useReferenceOffset", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("getReferenceOffset がエラー", async () => {
		getReferenceOffsetSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(
			() => useReferenceOffset(resultName, mfovNo, sfovNo, semType),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.errMsg).toBe("Not Found the Reference Offset.");
		});
	});

	test("semType 対象外(target)", async () => {
		const offsetX = 10;
		const offsetY = 20;
		getReferenceOffsetSpy.mockReturnValue(
			Promise.resolve({ x: offsetX, y: offsetY }),
		);

		const { result } = renderHook(
			() => useReferenceOffset(resultName, mfovNo, sfovNo, "target"),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).not.toBeCalled();
			expect(result.current.offsetX).toBe(0);
			expect(result.current.offsetY).toBe(0);
			expect(result.current.errMsg).toBe("");
		});
	});

	test("getReferenceOffset が成功", async () => {
		const offsetX = 10;
		const offsetY = 20;
		getReferenceOffsetSpy.mockReturnValue(
			Promise.resolve({ x: offsetX, y: offsetY }),
		);

		const { result } = renderHook(
			() => useReferenceOffset(resultName, mfovNo, sfovNo, semType),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.offsetX).toBe(offsetX);
			expect(result.current.offsetY).toBe(offsetY);
			expect(result.current.errMsg).toBe("");
		});
	});

	test("getReferenceOffset が成功(TestRun)", async () => {
		const offsetX = 10;
		const offsetY = 20;
		getReferenceOffsetSpy.mockReturnValue(
			Promise.resolve({ x: offsetX, y: offsetY }),
		);

		const testRunId = "test1";
		const testRunProcessedCount = 10;

		const { result } = renderHook(
			() =>
				useReferenceOffset(
					resultName,
					mfovNo,
					sfovNo,
					semType,
					testRunId,
					testRunProcessedCount,
				),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).toBeCalledWith(
				{ ...param, testRunId, testRunProcessedCount },
				controller.signal,
			);
			expect(result.current.offsetX).toBe(offsetX);
			expect(result.current.offsetY).toBe(offsetY);
			expect(result.current.errMsg).toBe("");
		});
	});

	test("getReferenceOffset がエラーのあと成功", async () => {
		getReferenceOffsetSpy.mockRejectedValue(new Error("fail"));

		const { result: resultNG } = renderHook(
			() => useReferenceOffset(resultName, mfovNo, sfovNo, semType),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).toBeCalledWith(param, controller.signal);
			expect(resultNG.current.errMsg).toBe("Not Found the Reference Offset.");
		});

		const offsetX = 10;
		const offsetY = 20;
		getReferenceOffsetSpy.mockReturnValue(
			Promise.resolve({ x: offsetX, y: offsetY }),
		);

		const { result: resultOK } = renderHook(
			() => useReferenceOffset(resultName, mfovNo, sfovNo, semType),
			{},
		);

		await waitFor(() => {
			expect(getReferenceOffsetSpy).toBeCalledWith(param, controller.signal);
			expect(resultOK.current.offsetX).toBe(offsetX);
			expect(resultOK.current.offsetY).toBe(offsetY);
			expect(resultOK.current.errMsg).toBe("");
		});
	});
});
