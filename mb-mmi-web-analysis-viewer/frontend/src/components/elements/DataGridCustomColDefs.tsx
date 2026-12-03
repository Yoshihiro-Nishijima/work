import type {
	GridRenderEditCellParams,
	GridValueFormatterParams,
} from "@mui/x-data-grid-pro";
import { toNumStr } from "~/utils/formatter";
import { clamp, isNumber } from "~/utils/numUtils";
import { NumberInput } from "./NumberInput";

const MAX_32BIT_INT = 2147483647;
/**
 * numberカラム用. 指定した数値を範囲内の整数文字列(桁区切り付)に変換.
 * @param value 変換元の値
 * @param min 最小値(default:0)
 * @param max 最大値(default:MAX_VALUE)
 * @returns 変換後の値に桁区切りを付加した文字列. 元の値が未定義なら空文字
 */
export const formatIntNumber = (
	params: GridValueFormatterParams,
	min = 0,
	max = MAX_32BIT_INT,
): string => {
	const value = params.value;
	if (value == null) return "";
	if (!isNumber(value)) return toNumStr(min);

	// 範囲内に補正して小数値を切り捨てて桁区切りを付加して返す
	return toNumStr(Math.floor(clamp(value, min, max)));
};

/**
 * singleSelectカラム用. 指定した値が選択対象リストに含まれない場合に先頭の値を返す.
 * @param params 変換元の値
 * @param valueOptions 選択対象リスト
 * @returns 選択対象リストの該当値
 */
export const formatSingleSelect = (
	params: GridValueFormatterParams,
	valueOptions: (string | number)[],
) => {
	const value = params.value;
	return valueOptions.includes(value) ? value : valueOptions[0];
};

/**
 * DataGridセル用の整数値入力フォーム
 * @param params DataGrid編集パラメータ
 * @param min 最小値(default:0)
 * @param max 最大値(default:32bit整数の最大値)
 * @returns 整数値入力フォーム
 */
export const IntNumInput = (
	params: GridRenderEditCellParams,
	min = 0,
	max = MAX_32BIT_INT,
) => {
	const value = params.value;
	return (
		<NumberInput
			num={value}
			setNum={(newValue: number) => {
				params.api.setEditCellValue({
					id: params.id,
					field: params.field,
					value: newValue,
				});
			}}
			step={1}
			min={min}
			max={max}
		/>
	);
};
