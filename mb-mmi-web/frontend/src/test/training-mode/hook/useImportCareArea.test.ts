import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { tableFromArrays, tableToIPC } from "@apache-arrow/ts";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as getCareAreaFile from "~/features/training-mode/api/getCareAreaFile";
import { useImportCareArea } from "~/features/training-mode/hooks/useImportCareArea";
import type { GetCareAreaParam } from "~/features/training-mode/type";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const addById = vi.fn();
const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
useSelectedSFovImageIdListSpy.mockReturnValue({
	add: vi.fn(),
	addById,
	addAll: vi.fn(),
	remove: vi.fn(),
	removeAll: vi.fn(),
	toggle: vi.fn(),
});

const getCareAreaFileSpy = vi.spyOn(getCareAreaFile, "getCareAreaFile");

const useRsultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "test_resultName";
const defaultRsultNameParam = {
	resultName,
	toolData: "tooldata",
	setResultName: vi.fn(),
};
useRsultNameSpy.mockReturnValue(defaultRsultNameParam);
const param: GetCareAreaParam = {
	resultName,
};
const controller = new AbortController();

describe("useImportCareArea", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		getCareAreaFileSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useImportCareArea プロパティの初期値確認", async () => {
		const { result } = renderHook(() => useImportCareArea(), {
			wrapper,
		});

		expect(result.current.importCareAreaMessage).toEqual([]);
		expect(result.current.isError).toBeFalsy();
	});

	test("importCareArea getCareAreaFileがエラーの場合、setIsErrorにtrue、setImportCareAreaMessageにエラーメッセージをセットする", async () => {
		getCareAreaFileSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useImportCareArea(), {
			wrapper,
		});

		act(() => {
			result.current.importCareArea();
		});

		await waitFor(() => {
			expect(getCareAreaFileSpy).toBeCalledWith(param, controller.signal);
			expect(addById).not.toBeCalled();
			expect(result.current.isError).toBeTruthy();
			expect(result.current.importCareAreaMessage).toEqual([
				"Could not read CareArea Data.",
			]);
		});
	});

	test("importCareArea getCareAreaFileが正常の場合、取得結果をセットする", async () => {
		const imageNoListData: number[] = [1, 2, 3, 5, 6, 8, 11, 13, 16, 17, 91];
		const makedArrowImageNoList = tableFromArrays({
			imageNo: new Int32Array(imageNoListData),
		});
		const ipcBuffer = tableToIPC(makedArrowImageNoList, "file");
		getCareAreaFileSpy.mockReturnValue(
			Promise.resolve(new Uint8Array(ipcBuffer).buffer),
		);

		const { result } = renderHook(() => useImportCareArea(), {
			wrapper,
		});

		await waitFor(() => {
			result.current.importCareArea();
		});

		await waitFor(() => {
			expect(getCareAreaFileSpy).toBeCalledWith(param, controller.signal);
			expect(addById).toBeCalledWith(imageNoListData);
			expect(result.current.isError).toBeFalsy();
			expect(result.current.importCareAreaMessage).toEqual([
				"CareArea Data added.",
			]);
		});
	});

	test("importCareArea getCareAreaFileが正常かつ取得結果が空の場合も、取得結果をセットする", async () => {
		const imageNoListData: number[] = [];
		const makedArrowImageNoList = tableFromArrays({
			imageNo: new Int32Array(imageNoListData),
		});
		const ipcBuffer = tableToIPC(makedArrowImageNoList, "file");
		getCareAreaFileSpy.mockReturnValue(
			Promise.resolve(new Uint8Array(ipcBuffer).buffer),
		);

		const { result } = renderHook(() => useImportCareArea(), {
			wrapper,
		});

		act(() => {
			result.current.importCareArea();
		});

		await waitFor(() => {
			expect(getCareAreaFileSpy).toBeCalledWith(param, controller.signal);
			expect(addById).toBeCalledWith(imageNoListData);
			expect(result.current.isError).toBeFalsy();
			expect(result.current.importCareAreaMessage).toEqual([
				"CareArea Data added.",
			]);
		});
	});

	test("resetMessage getCareAreaFile実行結果メッセージをクリアする", async () => {
		getCareAreaFileSpy.mockRejectedValue({ status: 404 });

		const { result } = renderHook(() => useImportCareArea(), {
			wrapper,
		});

		act(() => {
			result.current.importCareArea();
		});

		await waitFor(() => {
			expect(result.current.importCareAreaMessage).toEqual([
				"Could not read CareArea Data.",
			]);
		});

		act(() => {
			result.current.resetMessage();
		});

		await waitFor(() => {
			expect(result.current.importCareAreaMessage).toEqual([]);
		});
	});
});
