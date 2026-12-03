import { Backdrop, Box, CircularProgress, Typography } from "@mui/material";

interface LoadingOverlayProps {
	open: boolean;
	message?: string;
	zIndex?: number;
}

export const LoadingOverlay = ({
	open,
	message = "Loading...",
}: LoadingOverlayProps): JSX.Element => {
	return (
		<Backdrop
			open={open}
			sx={{
				bgcolor: "rgba(0, 0, 0, 0.8)",
				zIndex: (theme) => theme.zIndex.modal + 1,
			}}
		>
			<Box
				sx={{
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					justifyContent: "center",
					gap: 2,
				}}
			>
				<CircularProgress
					size={150}
					thickness={2.4}
					sx={{
						color: "white",
					}}
				/>
				<Typography
					sx={{
						color: "white",
						fontSize: "16pt",
					}}
				>
					{message}
				</Typography>
			</Box>
		</Backdrop>
	);
};
