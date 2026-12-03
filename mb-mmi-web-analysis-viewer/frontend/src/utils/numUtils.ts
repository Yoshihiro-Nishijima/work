// numberか否か(number型かつ NaN以外)

/**
 * 指定値が numberか否か(number型に変換できない場合はfalse)
 * @param value 値
 * @returns numberか否か
 */
// 型判定関数なので引数の型はunknownで良い
export const isNumber = (value: unknown): value is number => {
	return typeof value === "number" && !Number.isNaN(value);
};

/**
 * 指定値が正の整数か否か(number型かつ正の整数である場合はtrue)
 * @param value 値
 * @returns 正の整数か否か
 */
// 型判定関数なので引数の型はunknownで良い
export const isPositiveInteger = (value: unknown): value is number => {
	return typeof value === "number" && Number.isInteger(value) && value > 0;
};

/**
 * 指定値を範囲内に含まれるように補正
 * @param val 値
 * @param min 最小値
 * @param max 最大値
 * @returns 補正結果
 */
export const clamp = (val: number, min: number, max: number): number =>
	Math.min(Math.max(val, min), max);

export const round = (val: number, digits = 0): number => {
	const base = val >= 0 ? val : -1 * val;

	// 指数表記で小数点以下桁数の分だけ桁上げ
	const v = Number(`${base}e${digits}`);
	// 指数表記で四捨五入後の値を小数点以下桁数の分だけ桁下げ
	const rounded = Number(`${Math.round(v)}e-${digits}`);
	return val >= 0 || rounded === 0 ? rounded : -1 * rounded;
};
