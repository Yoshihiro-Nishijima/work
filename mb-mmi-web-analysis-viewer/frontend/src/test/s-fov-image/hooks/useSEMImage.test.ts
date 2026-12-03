import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	existsCoordAtom,
	useSEMImageValue,
	useSetSEMImage,
} from "~/features/s-fov-image/hooks/useSEMImage";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

describe("useFovList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("existsCoordAtom", async () => {
		const { result, rerender } = renderHook(
			() => {
				const existsCoord = useAtomValue(existsCoordAtom);
				return { ...useSetSEMImage(), existsCoord: existsCoord };
			},
			{ wrapper },
		);
		expect(result.current.existsCoord).toBeFalsy();
		result.current.setCoord(10, 10);
		rerender;
		await waitFor(() => {
			expect(result.current.existsCoord).toBeTruthy();
		});
	});

	test("useSEMImageValue 初期値", () => {
		const { result } = renderHook(() => useSEMImageValue(), { wrapper });
		expect(result.current.chipX).toBeUndefined();
		expect(result.current.chipY).toBeUndefined();
		expect(result.current.mFovNo).toBeUndefined();
		expect(result.current.sFovNo).toBeUndefined();
		expect(result.current.coordX).toBeUndefined();
		expect(result.current.coordY).toBeUndefined();
	});

	test("useSetSEMImage setChipIndex", async () => {
		const { result } = renderHook(
			() => {
				return { ...useSetSEMImage(), ...useSEMImageValue() };
			},
			{ wrapper },
		);
		const indexX = 10;
		const indexY = 20;
		result.current.setChipIndex(indexX, indexY);
		await waitFor(() => {
			expect(result.current.chipX).toBe(indexX);
			expect(result.current.chipY).toBe(indexY);
		});
	});

	test("useSetSEMImage setFovNo", async () => {
		const { result } = renderHook(
			() => {
				return { ...useSetSEMImage(), ...useSEMImageValue() };
			},
			{ wrapper },
		);
		const mFovNo = 10;
		const sFovNo = 20;
		result.current.setFovNo(mFovNo, sFovNo);
		await waitFor(() => {
			expect(result.current.mFovNo).toBe(mFovNo);
			expect(result.current.sFovNo).toBe(sFovNo);
		});
	});

	test("useSetSEMImage setCoord", async () => {
		const { result } = renderHook(
			() => {
				return { ...useSetSEMImage(), ...useSEMImageValue() };
			},
			{ wrapper },
		);
		const coordX = 10;
		const coordY = 20;
		result.current.setCoord(coordX, coordY);
		await waitFor(() => {
			expect(result.current.coordX).toBe(coordX);
			expect(result.current.coordY).toBe(coordY);
		});
	});

	test("useSetSEMImage reset", async () => {
		const { result } = renderHook(
			() => {
				return { ...useSetSEMImage(), ...useSEMImageValue() };
			},
			{ wrapper },
		);
		const indexX = 10;
		const indexY = 20;
		const mFovNo = 10;
		const sFovNo = 20;
		const coordX = 10;
		const coordY = 20;
		result.current.setChipIndex(indexX, indexY);
		result.current.setFovNo(mFovNo, sFovNo);
		result.current.setCoord(coordX, coordY);

		await waitFor(() => {
			expect(result.current.chipX).toBe(indexX);
			expect(result.current.chipY).toBe(indexY);
			expect(result.current.mFovNo).toBe(mFovNo);
			expect(result.current.sFovNo).toBe(sFovNo);
			expect(result.current.coordX).toBe(coordX);
			expect(result.current.coordY).toBe(coordY);
		});
		// reset
		result.current.reset();
		await waitFor(() => {
			expect(result.current.chipX).toBeUndefined();
			expect(result.current.chipY).toBeUndefined();
			expect(result.current.mFovNo).toBeUndefined();
			expect(result.current.sFovNo).toBeUndefined();
			expect(result.current.coordX).toBeUndefined();
			expect(result.current.coordY).toBeUndefined();
		});
	});
});
