import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useSetAtom } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getResultsRecord from "~/features/misc/api/getResultsRecord";
import {
	resultNameAtom,
	useResultName,
	useResultsRecord,
} from "~/features/misc/hooks/useResultName";
import type { ResultsRecord } from "~/features/misc/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const DefaultResultsRecord: ResultsRecord = {
	toolData: "",
	class: "",
	defectCount: 0,
	defectDensity: 0,
};
const ExpectResultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "",
	defectCount: 10,
	defectDensity: 10,
};

const getResultsRecordSpy = vi.spyOn(getResultsRecord, "getResultsRecord");
const controller = new AbortController();
const testResultName = "target";

describe("useResultName", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useResultName プロパティの初期値確認", () => {
		const { result } = renderHook(() => useResultName(), {
			wrapper,
		});

		expect(result.current.resultName).toEqual("");
		expect(result.current.toolData).toEqual("");
	});

	test("useResultName resultNameに値をセットする", () => {
		const { result } = renderHook(() => useResultName(), {
			wrapper,
		});

		act(() => {
			result.current.setResultName(testResultName);
		});

		expect(result.current.resultName).toEqual(testResultName);
	});

	test("useResultName toolData生成確認", () => {
		const generateToolData = "20221116_153000_yamasaki_Unique001_matching";
		const resultToolData = "yamasaki_Unique001_matching";
		const { result } = renderHook(() => useResultName(), {
			wrapper,
		});

		act(() => {
			result.current.setResultName(generateToolData);
		});

		expect(result.current.resultName).toEqual(generateToolData);
		expect(result.current.toolData).toEqual(resultToolData);
	});

	test("useResultsRecord プロパティの初期値確認", async () => {
		const { result } = renderHook(() => useResultsRecord(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.resultsRecord).toEqual(DefaultResultsRecord);
		});
	});

	test("useResultsRecord resultNameが空の場合、DefaultResultsRecordをセットする", async () => {
		const { result } = renderHook(
			() => {
				const { resultsRecord } = useResultsRecord();
				const setResultName = useSetAtom(resultNameAtom);
				setResultName("");
				return { resultsRecord };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			expect(getResultsRecordSpy).not.toBeCalled();
			expect(result.current.resultsRecord).toEqual(DefaultResultsRecord);
		});
	});

	test("useResultsRecord getResultsRecordがエラーの場合、DefaultResultsRecordをセットする", async () => {
		getResultsRecordSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(
			() => {
				const { resultsRecord } = useResultsRecord();
				const setResultName = useSetAtom(resultNameAtom);
				setResultName(testResultName);
				return { resultsRecord };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			expect(getResultsRecordSpy).toBeCalledWith(
				testResultName,
				controller.signal,
			);
			expect(result.current.resultsRecord).toEqual(DefaultResultsRecord);
		});
	});

	test("useResultsRecord getResultsRecordが正常の場合、取得結果をセットする", async () => {
		getResultsRecordSpy.mockResolvedValue(ExpectResultsRecord);

		const { result } = renderHook(
			() => {
				const { resultsRecord } = useResultsRecord();
				const setResultName = useSetAtom(resultNameAtom);
				setResultName(testResultName);
				return { resultsRecord };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			expect(getResultsRecordSpy).toBeCalledWith(
				testResultName,
				controller.signal,
			);
			expect(result.current.resultsRecord).toEqual(ExpectResultsRecord);
		});
	});

	test("refreshResultsRecord resultsRecordの値をリフレッシュする", async () => {
		getResultsRecordSpy.mockResolvedValue(ExpectResultsRecord);

		const { result } = renderHook(
			() => {
				const { resultsRecord, refreshResultsRecord } = useResultsRecord();
				const setResultName = useSetAtom(resultNameAtom);
				setResultName(testResultName);
				return { resultsRecord, refreshResultsRecord };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			expect(result.current.resultsRecord).toEqual(ExpectResultsRecord);
		});

		act(() => {
			result.current.refreshResultsRecord();
		});

		await waitFor(() => {
			expect(result.current.resultsRecord).toEqual(ExpectResultsRecord);
		});
	});
});
