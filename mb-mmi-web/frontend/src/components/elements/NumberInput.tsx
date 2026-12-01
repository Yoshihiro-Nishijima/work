/**
 * スピナー付き数値入力コンポーネント
 */
import { Input, type SxProps, type Theme } from "@mui/material";
import { useCallback, useLayoutEffect, useState } from "react";
import { round } from "~/utils/numUtils";

/**
 * 数値を指定範囲内で整形
 * @param num 対象数値
 * @param min 最小値
 * @param max 最大値
 * @param decimalPlaces 小数点以下桁数
 * @returns 整形後文字列
 */
function fixMaxMinDigits(
	num: number | undefined,
	min: number,
	max: number,
	decimalPlaces = 0,
): string {
	if (num == null) return "";
	if (num < min) return round(min, decimalPlaces).toFixed(decimalPlaces);
	if (num > max) return round(max, decimalPlaces).toFixed(decimalPlaces);
	return round(num, decimalPlaces).toFixed(decimalPlaces);
}

export interface NumberInputProp {
	num?: number;
	setNum: (x: number) => void;
	step?: number;
	min?: number;
	max?: number;
	decimalPlaces?: number;
	sx?: SxProps<Theme>;
	disabled?: boolean;
}

export const NumberInput = ({
	num,
	setNum,
	step = 1,
	min = 0,
	max = Number.MAX_VALUE,
	decimalPlaces = 0,
	sx,
	disabled = false,
}: NumberInputProp): JSX.Element => {
	const [displayValue, setDisplayValue] = useState(
		String(fixMaxMinDigits(num, min, max, decimalPlaces)),
	);
	const [updateNumByInput, setUpdateNumByInput] = useState(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies:  input内の自動成型が動いてしまうので num 変更時以外の更新は行わない
	useLayoutEffect(() => {
		if (updateNumByInput) {
			setUpdateNumByInput(false);
			return;
		}
		setDisplayValue(fixMaxMinDigits(num, min, max, decimalPlaces));
	}, [num]);

	const setInputValue = useCallback(
		(value: string): void => {
			setDisplayValue(value);
			setUpdateNumByInput(true);
			setNum(Number(value));
		},
		[setNum],
	);

	const handleChange = useCallback(
		(value: string): void => {
			if (Number.isNaN(value)) return;
			setInputValue(value);
		},
		[setInputValue],
	);

	// 入力フォーカスを失ったときは整形する
	const handleBlur = useCallback((): void => {
		setInputValue(
			fixMaxMinDigits(Number(displayValue), min, max, decimalPlaces),
		);
		setUpdateNumByInput(false);
	}, [decimalPlaces, displayValue, max, min, setInputValue]);
	return (
		<Input
			value={displayValue}
			size="small"
			inputProps={{
				step,
				min,
				max,
				type: "number",
				style: { textAlign: "right" },
			}}
			onChange={(e) => {
				handleChange(e.target.value);
			}}
			onBlur={handleBlur}
			sx={sx}
			disabled={disabled}
		/>
	);
};
