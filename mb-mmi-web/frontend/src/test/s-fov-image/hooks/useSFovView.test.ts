import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { RefObject } from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { useSFovView } from "~/features/s-fov-image/hooks/useSFovView";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

describe("useSFovView", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSFovView 初期値", () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		expect(result.current.scale).toBe(0.2);
		expect(result.current.position).toStrictEqual({ top: 0, left: 0 });
		expect(result.current.containerSize).toStrictEqual({ width: 0, height: 0 });
		expect(result.current.sFovSize).toStrictEqual({ width: 0, height: 0 });
	});

	test("useSFovView 値設定(setContainerSize)", async () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 10, height: 20 };
		result.current.setContainerSize(containerSize);

		await waitFor(() => {
			expect(result.current.containerSize).toStrictEqual(containerSize);
		});
	});

	test("useSFovView 値設定(setFovSize)", async () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		const sFovSize = { width: 10, height: 20 };

		result.current.setSFovSize(sFovSize);

		await waitFor(() => {
			expect(result.current.sFovSize).toStrictEqual(sFovSize);
		});
	});

	test("useSFovView 値設定(setPosition) 表示範囲最小以下", async () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 100, height: 100 };
		const sFovSize = { width: 100, height: 100 };
		const position = { left: 10, top: 10 };

		result.current.setContainerSize(containerSize);
		result.current.setSFovSize(sFovSize);
		result.current.setPosition(position);

		const left = containerSize.height / 2 - sFovSize.height * 0.2;
		const top = containerSize.height / 2 - sFovSize.height * 0.2;
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({ left, top });
		});
	});

	test("useSFovView 値設定(setPosition) 表示範囲内", async () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 100, height: 100 };
		const sFovSize = { width: 100, height: 100 };
		const position = { left: 40, top: 40 };

		result.current.setContainerSize(containerSize);
		result.current.setSFovSize(sFovSize);
		result.current.setPosition(position);

		const left = position.left;
		const top = position.top;
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({ left, top });
		});
	});

	test("useSFovView 値設定(setPosition) 表示範囲最大以上", async () => {
		const { result } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 100, height: 100 };
		const sFovSize = { width: 100, height: 100 };
		const position = { left: 70, top: 70 };

		result.current.setContainerSize(containerSize);
		result.current.setSFovSize(sFovSize);
		result.current.setPosition(position);

		const left = containerSize.height / 2;
		const top = containerSize.height / 2;
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({ left, top });
		});
	});

	test("useSFovView 値設定(updateScaleAndPosition) 基準値未指定", async () => {
		const { result, rerender } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 100, height: 100 };
		const sFovSize = { width: 100, height: 100 };
		const position = { left: 30, top: 30 };

		const containerElement = document.createElement("div");
		const containerRef: RefObject<HTMLDivElement> = {
			current: containerElement,
		};

		result.current.setContainerSize(containerSize);
		result.current.setSFovSize(sFovSize);
		result.current.setContainerRef(containerRef);
		result.current.setPosition(position);
		rerender();
		const left = position.left;
		const top = position.top;
		// Positionを確認するために、一旦別の値を設定
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({ left, top });
		});

		result.current.updateScaleAndPosition(0.25);
		// container の clientHeight/Width をセットする手段が無いので 0 固定のケースで確認する
		const calcLeft = left * (0.25 / 0.2);
		const calcTop = top * (0.25 / 0.2);
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({
				left: calcLeft,
				top: calcTop,
			});
			expect(result.current.scale).toStrictEqual(0.25);
		});
	});

	test("useSFovView 値設定(updateScaleAndPosition) 基準値指定", async () => {
		const { result, rerender } = renderHook(() => useSFovView(), { wrapper });
		const containerSize = { width: 100, height: 100 };
		const sFovSize = { width: 100, height: 100 };
		const position = { left: 30, top: 30 };

		const containerElement = document.createElement("div");
		const containerRef: RefObject<HTMLDivElement> = {
			current: containerElement,
		};

		result.current.setContainerSize(containerSize);
		result.current.setSFovSize(sFovSize);
		result.current.setContainerRef(containerRef);
		result.current.setPosition(position);
		rerender();
		const left = position.left;
		const top = position.top;
		// Positionを確認するために、一旦別の値を設定
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({ left, top });
		});

		const centerX = 50;
		const centerY = 50;
		result.current.updateScaleAndPosition(0.25, centerX, centerY);
		const calcLeft = centerX - (centerX - left) * (0.25 / 0.2);
		const calcTop = centerY - (centerY - top) * (0.25 / 0.2);
		await waitFor(() => {
			expect(result.current.position).toStrictEqual({
				left: calcLeft,
				top: calcTop,
			});
			expect(result.current.scale).toStrictEqual(0.25);
		});
	});
});
