import { TextField } from "@mui/material";
import type { GridFilterItem, GridFilterOperator } from "@mui/x-data-grid-pro";
import { getGridDateOperators } from "@mui/x-data-grid-pro";
import * as React from "react";
import { toLocalDateStr } from "~/utils/formatter";

// ネイティブ datetime-local（秒対応）のフィルタ入力
interface NativeDateTimeInputProps {
	item: GridFilterItem;
	applyValue: (item: GridFilterItem) => void;
	allowSeconds?: boolean;
}

const NativeDateTimeInput = (props: NativeDateTimeInputProps): JSX.Element => {
	const { item, applyValue, allowSeconds = true } = props;
	const [value, setValue] = React.useState(
		toLocalDateStr(item.value ?? null, "T"),
	);
	return (
		<TextField
			fullWidth
			label="Value"
			type="datetime-local"
			value={value}
			onChange={(e) => {
				const v = e.target.value;
				setValue(v);
				// ネイティブの datetime-local はローカルタイムとして解釈される
				// → new Date(v).getTime() は UTC基準のミリ秒
				const ms = v ? new Date(v).getTime() : Number.NaN;
				const epochSec = Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
				applyValue({ ...item, value: epochSec });
			}}
			inputProps={allowSeconds ? { step: 1 } : undefined}
			size="small"
			sx={{
				".MuiInputBase-input": {
					fontVariantNumeric: "tabular-nums",
				},
				// フィルタダイアログのColumnsやOperatorとの縦位置を合わせる
				paddingTop: "3px",
			}}
			InputLabelProps={{ shrink: true }}
		/>
	);
};

interface DateTimeWithSecondsOperatorsOptions {
	allowSeconds?: boolean;
}

export const dateTimeWithSecondsOperators = (
	options?: DateTimeWithSecondsOperatorsOptions,
): GridFilterOperator[] => {
	const { allowSeconds = true } = options ?? {};

	return getGridDateOperators(true).map((op) => ({
		...op,
		// 既定オペレーターのUIをネイティブ入力に差し替える
		InputComponent: (props: NativeDateTimeInputProps) => (
			<NativeDateTimeInput {...props} allowSeconds={allowSeconds} />
		),
	}));
};
