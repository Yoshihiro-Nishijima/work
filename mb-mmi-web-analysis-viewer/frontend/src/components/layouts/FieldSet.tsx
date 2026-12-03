/**
 * FieldSet コンポーネント
 */

import { Box, type SxProps, type Theme } from "@mui/material";
import type { ReactNode } from "react";

export interface FieldSetProp {
	legend: string;
	children: ReactNode;
	sx?: SxProps<Theme>;
}

export const Fieldset = ({
	legend,
	children,
	sx,
}: FieldSetProp): JSX.Element => {
	return (
		<Box component="fieldset" sx={{ borderWidth: "thin", ...sx }}>
			{/* text.secondary = rgba(0, 0, 0, 0.6) */}
			<legend style={{ fontSize: "small", color: "rgba(0, 0, 0, 0.6)" }}>
				{legend}
			</legend>
			{children}
		</Box>
	);
};
