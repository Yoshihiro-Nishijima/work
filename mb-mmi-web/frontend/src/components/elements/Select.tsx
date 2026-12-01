/**
 * Select コンポーネント
 */
import {
	FormControl,
	InputLabel,
	Select as MUISelect,
	MenuItem,
	type SelectChangeEvent,
	Stack,
	type SxProps,
	type Theme,
} from "@mui/material";
import type { ReactNode } from "react";

export interface SelectProp {
	item: string;
	setItem: (item: string) => void;
	selectOptions: string[];
	selectOptionsText?: string[];
	label?: string;
	sx?: SxProps<Theme>;
	menuItemSx?: SxProps<Theme>;
	disabled?: boolean;
	fullWidth?: boolean;
	renderOption?: (val: string, index: number) => ReactNode;
	onOpen?: () => void;
}

function getMaxOptionLen(options: string[]): number {
	return Math.max(...options.map((s) => s.length));
}

export const Select = ({
	item,
	setItem,
	selectOptions,
	selectOptionsText = [],
	label,
	sx,
	menuItemSx,
	disabled = false,
	fullWidth = false,
	renderOption,
	onOpen,
}: SelectProp): JSX.Element => {
	const handleChange = (e: SelectChangeEvent<unknown>): void => {
		setItem(e.target.value as string);
	};
	const optionMaxLen = getMaxOptionLen(selectOptions);
	const widthValue = fullWidth ? "100%" : `${optionMaxLen + 3}ch`;
	return label != null ? (
		/** ラベル指定(MaterialUI風にラベル表示) */
		<FormControl variant="standard" sx={{ width: widthValue }}>
			<InputLabel id={`${label}-select-label`}>{label}</InputLabel>
			<MUISelect
				labelId={`${label}-select-label`}
				value={item}
				label={label}
				onChange={handleChange}
				sx={sx}
				disabled={disabled}
				displayEmpty
				onOpen={onOpen}
			>
				{selectOptions.map((val, index) => (
					<MenuItem key={val} value={val} sx={menuItemSx}>
						{renderOption ? (
							<Stack direction="row" alignItems="left" spacing={1}>
								{renderOption(val, index)}
								{selectOptionsText.length > 0 ? selectOptionsText[index] : val}
							</Stack>
						) : selectOptionsText.length > 0 ? (
							selectOptionsText[index]
						) : (
							val
						)}
					</MenuItem>
				))}
			</MUISelect>
		</FormControl>
	) : (
		/** ラベル未指定はそのままSELECTコンポーネントを使用 */
		<MUISelect
			value={item}
			onChange={handleChange}
			sx={{ width: widthValue, ...sx }}
			disabled={disabled}
			displayEmpty
			onOpen={onOpen}
		>
			{selectOptions.map((val, index) => (
				<MenuItem key={val} value={val} sx={menuItemSx}>
					{renderOption ? (
						<Stack direction="row" alignItems="left" spacing={1}>
							{renderOption(val, index)}
							{selectOptionsText.length > 0 ? selectOptionsText[index] : val}
						</Stack>
					) : selectOptionsText.length > 0 ? (
						selectOptionsText[index]
					) : (
						val
					)}
				</MenuItem>
			))}
		</MUISelect>
	);
};
