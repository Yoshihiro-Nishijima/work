import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { StyledTableInfo } from "~/components/elements";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as getImagesDefectInfo from "~/features/info-and-defect/api/getImagesDefectInfo";
import * as getTestRunDefectInfo from "~/features/info-and-defect/api/getTestRunDefectInfo";
import {
	useImagesDefectInfo,
	useTestRunDefectInfo,
} from "~/features/info-and-defect/hooks/useDefectInfo";
import type { DefectGetParam } from "~/features/info-and-defect/types";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useResultName from "~/features/misc/hooks/useResultName";
import type { InfoTable } from "~/features/misc/types";
import * as useTestRunState from "~/features/recipe/hooks";

const testDataImagesDefectInfo: InfoTable[] = [
	{ column: "Defects", data: 100 },
	{ column: "Density", data: "658224 / mm²" },
];
const testDataImagesDefectInfoTable: StyledTableInfo[] = [
	{ item: "Defects", value: 100 },
	{ item: "Density", value: "658224 / mm²" },
];
const testDataTestRunDefectInfo: InfoTable[] = [
	{ column: "Defects", data: 120 },
	{ column: "Density", data: "487731 / mm²" },
];
const testDataTestRunDefectInfoTable: StyledTableInfo[] = [
	{ item: "Defects", value: 120 },
	{ item: "Density", value: "487731 / mm²" },
];

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "result";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const mfovnoForSEMImage = 1;
const useMfovnoForSEMImageSpyDefault = {
	mfovnoForSEMImage,
	setMfovnoForSEMImage: vi.fn(),
};

const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const sfovnoForSEMImage = 2;
const useSfovnoForSEMImageSpyDefault = {
	sfovnoForSEMImage,
	setSfovnoForSEMImage: vi.fn(),
	initSFovViewSEMImageInfo: vi.fn(),
};

const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
const testRunId = "1";
const useTestRunStateSpyDefault = { testRunId, setTestRunId: vi.fn() };
useTestRunStateSpy.mockReturnValue(useTestRunStateSpyDefault);

const getImagesDefectInfoSpy = vi.spyOn(
	getImagesDefectInfo,
	"getImagesDefectInfo",
);
const getTestRunDefectInfoSpy = vi.spyOn(
	getTestRunDefectInfo,
	"getTestRunDefectInfo",
);

const controller = new AbortController();
const param: DefectGetParam = {
	target: resultName,
	mfovNo: mfovnoForSEMImage,
	sfovNo: sfovnoForSEMImage,
};

describe("useDefectInfo", () => {
	afterAll(() => {
		vi.restoreAllMocks();
	});

	describe("useImagesDefectInfo", () => {
		afterEach(() => {
			cleanup();
			vi.clearAllMocks();
		});
		test("defectInfoTable resultNameが空の場合", async () => {
			useResultNameSpy.mockReturnValue({
				...useResultNameSpyDefault,
				resultName: "",
			});

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable mfovnoForSEMImageがnullの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue({
				...useMfovnoForSEMImageSpyDefault,
				mfovnoForSEMImage: undefined,
			});

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable sfovnoForSEMImageがnullの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue({
				...useSfovnoForSEMImageSpyDefault,
				sfovnoForSEMImage: undefined,
			});

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable mfovnoForSEMImageが0の場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue({
				...useMfovnoForSEMImageSpyDefault,
				mfovnoForSEMImage: 0,
			});
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable sfovnoForSEMImageが0の場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue({
				...useSfovnoForSEMImageSpyDefault,
				sfovnoForSEMImage: 0,
			});

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable getImagesDefectInfoがエラーの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
			getImagesDefectInfoSpy.mockRejectedValue(new Error("fail"));

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).toBeCalledWith(param, controller.signal);
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable getImagesDefectInfoが成功の場合、結果を格納する", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
			getImagesDefectInfoSpy.mockReturnValue(
				Promise.resolve(testDataImagesDefectInfo),
			);

			const { result } = renderHook(() => useImagesDefectInfo(), {
				wrapper,
			});

			await waitFor(() => {
				expect(getImagesDefectInfoSpy).toBeCalledWith(param, controller.signal);
				expect(result.current.defectInfoTable).toEqual(
					testDataImagesDefectInfoTable,
				);
			});
		});
	});

	describe("useTestRunDefectInfo", () => {
		afterEach(() => {
			cleanup();
			vi.clearAllMocks();
		});

		test("useTestRunDefectInfo defectInfoTable初期値確認", async () => {
			const { result } = renderHook(() => useTestRunDefectInfo(), { wrapper });

			expect(result.current.defectInfoTable).toEqual([]);
		});

		test("defectInfoTable resultNameが空の場合", async () => {
			useResultNameSpy.mockReturnValue({
				...useResultNameSpyDefault,
				resultName: "",
			});

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable mfovnoForSEMImageがnullの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue({
				...useMfovnoForSEMImageSpyDefault,
				mfovnoForSEMImage: undefined,
			});

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable sfovnoForSEMImageがnullの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue({
				...useSfovnoForSEMImageSpyDefault,
				sfovnoForSEMImage: undefined,
			});

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable mfovnoForSEMImageが0の場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue({
				...useMfovnoForSEMImageSpyDefault,
				mfovnoForSEMImage: 0,
			});
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).not.toBeCalled();
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable getTestRunDefectInfoがエラーの場合", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
			getTestRunDefectInfoSpy.mockReturnValue(
				Promise.reject(new Error("fail")),
			);

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).toBeCalledWith(
					param.target,
					testRunId,
					controller.signal,
				);
				expect(result.current.defectInfoTable).toEqual([]);
			});
		});

		test("defectInfoTable getTestRunDefectInfoが成功の場合、結果を格納する", async () => {
			useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
			useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
			getTestRunDefectInfoSpy.mockReturnValue(
				Promise.resolve(testDataTestRunDefectInfo),
			);

			const { result } = renderHook(() => useTestRunDefectInfo(), {
				wrapper,
			});

			act(() => {
				result.current.updateTestRunDefectInfoTable();
			});

			await waitFor(() => {
				expect(getTestRunDefectInfoSpy).toBeCalledWith(
					param.target,
					testRunId,
					controller.signal,
				);
				expect(result.current.defectInfoTable).toEqual(
					testDataTestRunDefectInfoTable,
				);
			});
		});
	});
});
