/**
 * ProgressBar コンポーネント
 */
import { Box, LinearProgress, Typography } from "@mui/material";

interface ProgressBarProps {
	value?: number;
	minWidth?: number;
	height?: number;
}

export const ProgressBar = ({
	value = 0,
	minWidth = 100,
	height = 20,
}: ProgressBarProps): JSX.Element => {
	return (
		<Box sx={{ minWidth, position: "relative" }}>
			<LinearProgress value={value} variant="determinate" sx={{ height }} />
			<Typography
				style={{
					position: "absolute",
					color: "white",
					top: 0,
					left: "50%",
					transform: "translateX(-50%)",
				}}
			>
				{value}%
			</Typography>
		</Box>
	);
};
