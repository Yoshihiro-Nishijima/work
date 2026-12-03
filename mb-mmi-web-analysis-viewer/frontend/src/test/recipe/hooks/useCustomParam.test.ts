import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, describe, expect, test } from "vitest";

import { useCustomParam } from "~/features/recipe/hooks/useCustomParam";
import type { Design, ToneType } from "~/features/recipe/types";

describe("useCustomParam", () => {
	afterAll(() => {
		cleanup();
	});
	const { result } = renderHook(() => useCustomParam(), {
		wrapper,
	});
	const custumParam = {
		tone: "Clear",
		sizeX: 1,
		sizeY: 2,
		pitchX: 3,
		pitchY: 4,
		shiftX: 5,
		shiftY: 6,
	};

	const customDesign: Omit<Design, "enabled"> = {
		designType: "Custom",
		manualLayout: {
			tone: "Clear",
			category: "H-Line",
			// 非活性項目も送信対象となるのでそのまま設定
			sizeX: 1,
			sizeY: 2,
			pitchX: 3,
			pitchY: 4,
			shiftX: 5,
			shiftY: 6,
		},
	};

	test("categoryの初期値確認", () => {
		expect(result.current.category).toBe(undefined);
	});
	test("toneの初期値確認", () => {
		expect(result.current.tone).toBe(undefined);
	});
	test("sizeXの初期値確認", () => {
		expect(result.current.sizeX).toBe(undefined);
	});
	test("sizeYの初期値確認", () => {
		expect(result.current.sizeY).toBe(undefined);
	});
	test("pitchXの確認", () => {
		expect(result.current.pitchX).toBe(undefined);
	});
	test("pitchYの初期値確認", () => {
		expect(result.current.pitchY).toBe(undefined);
	});
	test("shiftXの初期値確認", () => {
		expect(result.current.shiftX).toBe(undefined);
	});
	test("shiftYの初期値確認", () => {
		expect(result.current.shiftY).toBe(undefined);
	});
	test("enableLayoutXの初期値確認", () => {
		expect(result.current.enableLayoutX).toBe(true);
	});
	test("enableLayoutYの初期値確認", () => {
		expect(result.current.enableLayoutY).toBe(true);
	});
	test("setCategoryの確認", () => {
		const param = "H-Line";
		act(() => {
			result.current.setCategory(param);
		});
		expect(result.current.category).toBe(param);
	});
	test("setToneの確認", () => {
		act(() => {
			result.current.setTone(custumParam.tone as ToneType);
		});
		expect(result.current.tone).toBe(custumParam.tone);
	});
	test("setSizeXの確認", () => {
		act(() => {
			result.current.setSizeX(custumParam.sizeX);
		});
		expect(result.current.sizeX).toBe(custumParam.sizeX);
	});
	test("setSizeYの確認", () => {
		act(() => {
			result.current.setSizeY(custumParam.sizeY);
		});
		expect(result.current.sizeY).toBe(custumParam.sizeY);
	});
	test("setPitchXの確認", () => {
		act(() => {
			result.current.setPitchX(custumParam.pitchX);
		});
		expect(result.current.pitchX).toBe(custumParam.pitchX);
	});
	test("setPitchYの確認", () => {
		act(() => {
			result.current.setPitchY(custumParam.pitchY);
		});
		expect(result.current.pitchY).toBe(custumParam.pitchY);
	});
	test("setShiftXの確認", () => {
		act(() => {
			result.current.setShiftX(custumParam.shiftX);
		});
		expect(result.current.shiftX).toBe(custumParam.shiftX);
	});
	test("setShiftYの確認", () => {
		act(() => {
			result.current.setShiftY(custumParam.shiftY);
		});
		expect(result.current.shiftY).toBe(custumParam.shiftY);
	});
	test("customDesignの確認", () => {
		expect(result.current.customDesign).toEqual(customDesign);
	});
});
