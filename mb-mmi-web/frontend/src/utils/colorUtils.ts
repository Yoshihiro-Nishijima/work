type RGB = { r: number; g: number; b: number };
type HSL = { h: number; s: number; l: number };

/**
 * 16進数カラーをRGB形式に変換
 */
function hexToRgb(hex: string): RGB {
	const n = hex.replace("#", "");
	return {
		r: Number.parseInt(n.slice(0, 2), 16),
		g: Number.parseInt(n.slice(2, 4), 16),
		b: Number.parseInt(n.slice(4, 6), 16),
	};
}

/**
 * RGB値を正規化後にリニア化
 * WCAG 2.0 相対輝度計算の中間ステップ
 */
function toLinear(v: number): number {
	const vn = v / 255;
	return vn <= 0.03928 ? vn / 12.92 : ((vn + 0.055) / 1.055) ** 2.4;
}

/**
 * RGB値から相対輝度を計算
 * WCAG 2.0 の相対輝度計算アルゴリズムに準拠
 */
function luminance({ r, g, b }: RGB): number {
	return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(l1: number, l2: number): number {
	const [a, b] = l1 >= l2 ? [l1, l2] : [l2, l1];
	return (a + 0.05) / (b + 0.05);
}

/**
 * RGBからHSLへ変換
 */
function rgbToHsl({ r, g, b }: RGB): HSL {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;

	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	let h = 0;
	let s = 0;
	const l = (max + min) / 2;

	if (max !== min) {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

		switch (max) {
			case rn:
				h = (gn - bn) / d + (gn < bn ? 6 : 0);
				break;
			case gn:
				h = (bn - rn) / d + 2;
				break;
			case bn:
				h = (rn - gn) / d + 4;
				break;
		}
		h *= 60;
	}

	return { h, s, l };
}

/**
 * HSLからRGBへ変換
 */
function hslToRgb({ h, s, l }: HSL): RGB {
	const c = (1 - Math.abs(2 * l - 1)) * s;
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
	const m = l - c / 2;

	let r = 0;
	let g = 0;
	let b = 0;

	if (h < 60) [r, g, b] = [c, x, 0];
	else if (h < 120) [r, g, b] = [x, c, 0];
	else if (h < 180) [r, g, b] = [0, c, x];
	else if (h < 240) [r, g, b] = [0, x, c];
	else if (h < 300) [r, g, b] = [x, 0, c];
	else [r, g, b] = [c, 0, x];

	return {
		r: Math.round((r + m) * 255),
		g: Math.round((g + m) * 255),
		b: Math.round((b + m) * 255),
	};
}

/**
 * RGBから16進数カラーへ変換
 */
function rgbToHex({ r, g, b }: RGB): string {
	// 念のためクランプしてから16進数に変換
	return `#${[r, g, b]
		.map((v) => Math.max(0, Math.min(255, v)))
		.map((v) => v.toString(16).padStart(2, "0"))
		.join("")}`;
}

/**
 * 背景色に対して指定コントラストを満たす文字色を探索
 */
export function getAdaptiveTextColor(
	backgroundHex: string | undefined,
	targetContrast = 4.5,
): string | undefined {
	if (backgroundHex == null) return undefined;

	const bgRgb = hexToRgb(backgroundHex);
	const bgLum = luminance(bgRgb);
	const bgHsl = rgbToHsl(bgRgb);

	// 明るい背景なら暗く、暗い背景なら明るく
	const direction = bgLum < 0.5 ? 1 : -1;

	for (let i = 0; i <= 100; i++) {
		const l = bgHsl.l + direction * i * 0.01;
		if (l < 0 || l > 1) break;

		const textRgb = hslToRgb({
			h: bgHsl.h,
			// 彩度調整
			s: bgHsl.s * 0.25,
			l,
		});

		const textLum = luminance(textRgb);
		if (contrastRatio(bgLum, textLum) >= targetContrast) {
			return rgbToHex(textRgb);
		}
	}

	// 念のためのフォールバック
	return bgLum < 0.5 ? "#ffffff" : "#000000";
}
