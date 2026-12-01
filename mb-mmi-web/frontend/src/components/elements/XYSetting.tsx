import {
	Box,
	Stack,
	type SxProps,
	type Theme,
	Typography,
} from "@mui/material";

import { NumberInput } from "~/components/elements";
import { Fieldset } from "~/components/layouts";

const MIN = 0.0;
const MAX = 999999;
const STEP = 0.001;

export interface XYSettingProp {
	legend: string;
	x: number;
	y: number;
	setX: (x: number) => void;
	setY: (y: number) => void;
	labelX?: string;
	labelY?: string;
	disabledX?: boolean;
	disabledY?: boolean;
	min?: number;
	max?: number;
	step?: number;
	decimalPlaces?: number;
	sx?: SxProps<Theme>;
}

export const XYSetting = ({
	legend,
	x,
	y,
	setX,
	setY,
	disabledX = false,
	disabledY = false,
	labelX = "X",
	labelY = "Y",
	min = MIN,
	max = MAX,
	step = STEP,
	decimalPlaces = 0,
	sx,
}: XYSettingProp): JSX.Element => {
	const disabledTypographyX = {
		color: disabledX ? "text.disabled" : "text.secondary",
	};
	const disabledTypographyY = {
		color: disabledY ? "text.disabled" : "text.secondary",
	};
	return (
		<Fieldset legend={legend}>
			<Stack direction="row" spacing={1}>
				<Box>
					<Typography fontSize="small" mb={1} sx={disabledTypographyX}>
						{labelX}
					</Typography>
					<NumberInput
						num={x}
						setNum={setX}
						step={step}
						min={min}
						max={max}
						disabled={disabledX}
						decimalPlaces={decimalPlaces}
						sx={sx}
					/>
				</Box>
				<Box>
					<Typography fontSize="small" mb={1} sx={disabledTypographyY}>
						{labelY}
					</Typography>
					<NumberInput
						num={y}
						setNum={setY}
						step={step}
						min={min}
						max={max}
						disabled={disabledY}
						decimalPlaces={decimalPlaces}
						sx={sx}
					/>
				</Box>
			</Stack>
		</Fieldset>
	);
};
