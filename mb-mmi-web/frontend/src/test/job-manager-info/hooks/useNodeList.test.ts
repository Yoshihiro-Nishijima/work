import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getNode from "~/features/job-manager-info/api/getNode";
import { useNodeList } from "~/features/job-manager-info/hooks/useNodeList";
import node from "~/mocks/node-list.json";

const getNodespy = vi.spyOn(getNode, "getNode");
describe("useNodeList", () => {
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("render後のstateの確認", async () => {
		getNodespy.mockResolvedValue(node.nodes);
		const { result } = renderHook(() => useNodeList(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.nodeList).toStrictEqual(node.nodes);
		});
	});

	test("getNode実行時のエラー処理の確認", async () => {
		getNodespy.mockRejectedValue(new Error("fail"));
		const { result } = renderHook(() => useNodeList(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.nodeList).toEqual([]);
		});
	});
});
