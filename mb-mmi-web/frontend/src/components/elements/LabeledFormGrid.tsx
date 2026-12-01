/**
 * FieldSet コンポーネント
 */

import { Grid, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { clamp } from "~/utils/numUtils";

interface LabeledFormGridProp {
	label: string;
	children: ReactNode;
	labelAlign?: "left" | "center" | "right";
	labelXs?: number;
	childXs?: number;
	disabled?: boolean;
}

export const LabeledFormGrid = ({
	label: legend,
	children,
	labelAlign = "right",
	labelXs = 4,
	childXs = 8,
	disabled = false,
}: LabeledFormGridProp): JSX.Element => {
	const textColor = disabled ? "text.disabled" : "text.secondary";
	const adjustedLabelXs = clamp(labelXs, 1, 11);
	// xsが1行分の12を超えないように調整
	const adjustedChildXs =
		adjustedLabelXs + childXs === 12 ? childXs : 12 - adjustedLabelXs;
	return (
		<Grid container alignItems="baseline">
			<Grid item xs={adjustedLabelXs}>
				<Typography
					variant="body2"
					textAlign={labelAlign}
					mr={1}
					color={textColor}
				>
					{legend}
				</Typography>
			</Grid>
			<Grid item xs={adjustedChildXs}>
				{children}
			</Grid>
		</Grid>
	);
};
