import SettingsIcon from "@mui/icons-material/Settings";
import { Box, Button, Stack, Tooltip, Typography } from "@mui/material";
import { toNumStr } from "~/utils/formatter";
import {
	type ColorMapPresetId,
	type ColorMapSettings,
	getColorMapGradient,
	getColorMapTicks,
} from "../utils/colorMap";

export const getVerticalColorMapGradient = (
	presetId: ColorMapPresetId,
): string => getColorMapGradient(presetId).replace("to right", "to top");

interface ColorMapProps {
	showHeatMap: boolean;
	settings: ColorMapSettings;
	maxChipCount: number | null;
	onOpenSettings: () => void;
}

export const ColorMap = ({
	showHeatMap,
	settings,
	maxChipCount,
	onOpenSettings,
}: ColorMapProps): JSX.Element | null => {
	if (!showHeatMap) return null;

	return (
		<Box
			sx={{
				width: "100%",
				height: "100%",
				minWidth: 0,
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				gap: 0.5,
			}}
		>
			<Typography
				variant="subtitle2"
				sx={{
					width: "100%",
					textAlign: "center",
					whiteSpace: "nowrap",
				}}
			>
				Color Map
			</Typography>
			<Box
				sx={{
					display: "flex",
					flex: 1,
					minHeight: 0,
					width: 48,
					justifyContent: "center",
					gap: 0.25,
				}}
			>
				<Box
					sx={{
						width: 8,
						flex: "0 0 8px",
						minHeight: 0,
						border: "1px solid",
						borderColor: "divider",
					}}
				>
					<div
						data-testid="color-map-gradient"
						role="img"
						aria-label="Color scale"
						style={{
							width: "100%",
							height: "100%",
							background: getVerticalColorMapGradient(settings.presetId),
						}}
					/>
				</Box>
				{maxChipCount != null && (
					<Stack
						justifyContent="space-between"
						alignItems="flex-end"
						minWidth={0}
						aria-label="Color scale values"
					>
						{[...getColorMapTicks(maxChipCount === 0 ? 0 : settings.maxCount)]
							.reverse()
							.map((tick, index) => (
								<Typography
									key={`${index}-${tick}`}
									data-testid="color-map-tick"
									variant="caption"
								>
									{toNumStr(tick)}
								</Typography>
							))}
					</Stack>
				)}
			</Box>
			<Tooltip title="Color Map settings">
				<span
					style={{
						display: "block",
						width: "100%",
						pointerEvents:
							maxChipCount != null && maxChipCount > 0 ? "auto" : "none",
					}}
				>
					<Button
						aria-label="Color Map settings"
						size="small"
						startIcon={<SettingsIcon fontSize="small" />}
						disabled={maxChipCount == null || maxChipCount <= 0}
						onClick={onOpenSettings}
						sx={{
							width: "100%",
							minWidth: 0,
							minHeight: 0,
							flexDirection: "row",
						}}
					>
						Setting
					</Button>
				</span>
			</Tooltip>
		</Box>
	);
};
