/**
 * インクリメントサーチ付きリストボックスコンポーネント
 */
import {
	Autocomplete,
	Box,
	type SxProps,
	TextField,
	type Theme,
} from "@mui/material";
import type { SyntheticEvent } from "react";

interface ListBoxProp {
	text: string;
	setText: (text: string) => void;
	label?: string;
	selectOptions: string[];
	sx?: SxProps<Theme>;
	isReadonly?: boolean;
	loading?: boolean;
	open?: boolean;
	onOpen?: (event: SyntheticEvent) => void;
	onClose?: (event: SyntheticEvent, reason: string) => void;
}

export const ListBox = ({
	text,
	setText,
	label,
	selectOptions,
	sx,
	isReadonly = false,
	...rest
}: ListBoxProp): JSX.Element => {
	return (
		<Autocomplete
			disablePortal
			value={selectOptions.includes(text) ? text : null}
			size="small"
			disabled={isReadonly}
			onChange={(_event, newValue) => {
				setText(newValue ?? "");
			}}
			options={selectOptions}
			renderOption={(props, option) => {
				return (
					<Box component="li" key={option} {...props}>
						{option}
					</Box>
				);
			}}
			renderInput={(params) => <TextField {...params} label={label} sx={sx} />}
			{...rest}
		/>
	);
};
