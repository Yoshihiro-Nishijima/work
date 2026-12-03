import { AppBar, Typography } from "@mui/material";
import { Box, type SxProps, type Theme } from "@mui/system";

export interface TitleBarProp {
	title: string;
	sx?: SxProps<Theme>;
	enableShadow?: boolean;
}

export const TitleBar = ({
	title,
	sx,
	enableShadow = false,
}: TitleBarProp): JSX.Element => {
	if (enableShadow) {
		return (
			<AppBar
				position="static"
				sx={{
					zIndex: (theme) => (theme.zIndex.appBar ?? 1100) + 1,
					...sx,
				}}
			>
				<Typography ml={2}>{title}</Typography>
			</AppBar>
		);
	}

	return (
		<Box
			sx={{
				height: 40,
				color: "white",
				backgroundColor: "primary.main",
				borderTopStyle: "solid",
				borderTopColor: "primary.dark",
				...sx,
			}}
		>
			<Typography ml={2}>{title}</Typography>
		</Box>
	);
};
