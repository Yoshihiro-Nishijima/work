import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getAdaptiveTextColor } from "~/utils/colorUtils";

type Rgb = { r: number; g: number; b: number };

//  -----------------------------------
// テスト検証用に colorUtils.ts の ローカル関数をコピペ
const hexToRgb = (hex: string): Rgb => {
	const normalized = hex.replace("#", "");
	return {
		r: Number.parseInt(normalized.slice(0, 2), 16),
		g: Number.parseInt(normalized.slice(2, 4), 16),
		b: Number.parseInt(normalized.slice(4, 6), 16),
	};
};

const toLinear = (value: number): number => {
	const normalized = value / 255;
	return normalized <= 0.03928
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = ({ r, g, b }: Rgb): number => {
	return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};
//  -----------------------------------

/**
 * テスト検証用ユーティリティ: 背景色と文字色のコントラスト比を計算
 * getAdaptiveTextColor() の結果の検証で使用
 */
const contrastRatio = (backgroundHex: string, textHex: string): number => {
	const backgroundLuminance = luminance(hexToRgb(backgroundHex));
	const textLuminance = luminance(hexToRgb(textHex));
	const [light, dark] =
		backgroundLuminance >= textLuminance
			? [backgroundLuminance, textLuminance]
			: [textLuminance, backgroundLuminance];

	return (light + 0.05) / (dark + 0.05);
};

describe("colorUtils", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("明るい背景色に対して十分なコントラストの文字色を返す", () => {
		// Arrange
		const backgroundHex = "#ffffff";

		// Act
		const textHex = getAdaptiveTextColor(backgroundHex);

		// Assert
		expect(textHex).toBeDefined();
		if (textHex == null) throw new Error("textHex undefined");
		expect(textHex).toMatch(/^#[0-9a-f]{6}$/i);
		expect(textHex).not.toBe(backgroundHex);
		expect(contrastRatio(backgroundHex, textHex)).toBeGreaterThanOrEqual(4.5);
	});

	test("暗い背景色に対して十分なコントラストの文字色を返す", () => {
		// Arrange
		const backgroundHex = "#000000";

		// Act
		const textHex = getAdaptiveTextColor(backgroundHex);

		// Assert
		expect(textHex).toBeDefined();
		if (textHex == null) throw new Error("textHex undefined");
		expect(textHex).toMatch(/^#[0-9a-f]{6}$/i);
		expect(textHex).not.toBe(backgroundHex);
		expect(contrastRatio(backgroundHex, textHex)).toBeGreaterThanOrEqual(4.5);
	});

	test("到達不能なコントラスト比を指定した場合は明るい背景で黒にフォールバックする", () => {
		// Arrange
		const backgroundHex = "#ffffff";

		// Act
		const textHex = getAdaptiveTextColor(backgroundHex, 22);

		// Assert
		expect(textHex).toBe("#000000");
	});

	test("到達不能なコントラスト比を指定した場合は暗い背景で白にフォールバックする", () => {
		// Arrange
		const backgroundHex = "#000000";

		// Act
		const textHex = getAdaptiveTextColor(backgroundHex, 22);

		// Assert
		expect(textHex).toBe("#ffffff");
	});
	test("背景色指定不備時は undefined", () => {
		// Arrange
		const backgroundHex = undefined;

		// Act
		const textHex = getAdaptiveTextColor(backgroundHex);

		// Assert
		expect(textHex).toBeUndefined();
	});
});
