import AddIcon from "@mui/icons-material/Add";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import {
	Alert,
	Box,
	Button,
	CircularProgress,
	Stack,
	Typography,
} from "@mui/material";

import { useValueRangeFilterList } from "../hooks/useValueRangeFilterList";
import type {
	DefectCategoryCondition,
	DefectFilterCondition,
	SliderCondition,
	SnapshotPreparationStatus,
	SnapshotReference,
} from "../types/analysisViewerHistogram";
import { ValueRangeFilterItem } from "./ValueRangeFilterItem";

export type ValueRangeFilterListProps = {
	resultName: string;
	snapshot: SnapshotReference | null;
	snapshotStatus: SnapshotPreparationStatus;
	snapshotError: string | null;
	filterConditions: readonly DefectFilterCondition[];
	categoryConditions: readonly DefectCategoryCondition[] | null;
	conditionVersion: number;
	onSliderConditionsChange?: (conditions: SliderCondition[]) => void;
	onSnapshotReload: () => void;
};

export const ValueRangeFilterList = (
	props: ValueRangeFilterListProps,
): JSX.Element => {
	const { resultName, snapshotStatus, snapshotError } = props;
	const { model, actions, isInteractive } = useValueRangeFilterList(props);

	return (
		<Box
			sx={{
				display: "flex",
				flexDirection: "column",
				height: "100%",
				minHeight: 0,
			}}
		>
			<Stack
				direction="row"
				alignItems="center"
				spacing={1}
				sx={{
					px: 1.5,
					py: 1,
					borderBottom: "1px solid",
					borderColor: "divider",
				}}
			>
				<Typography variant="subtitle2" sx={{ flex: 1 }}>
					Analysis Viewer Histogram — {resultName}
				</Typography>
				<Button
					size="small"
					startIcon={<RestartAltIcon />}
					disabled={!isInteractive || model.rows.length === 0}
					onClick={actions.resetAllRanges}
				>
					Reset ranges
				</Button>
				<Button
					size="small"
					startIcon={<AddIcon />}
					disabled={!isInteractive}
					onClick={actions.addRow}
				>
					Add row
				</Button>
				<Button
					size="small"
					startIcon={<DeleteSweepIcon />}
					disabled={!isInteractive || model.rows.length === 0}
					onClick={actions.clearRows}
				>
					Remove all
				</Button>
			</Stack>
			{snapshotStatus === "preparing" && (
				<Box
					component="output"
					sx={{ display: "flex", alignItems: "center", gap: 1, p: 1.5 }}
				>
					<CircularProgress size={18} />
					<Typography variant="body2">
						Preparing histogram snapshot...
					</Typography>
				</Box>
			)}
			{(snapshotStatus === "error" || model.snapshotStatus === "error") && (
				<Alert
					severity="error"
					action={
						<Button color="inherit" size="small" onClick={actions.reload}>
							Retry
						</Button>
					}
				>
					{model.snapshotError ??
						snapshotError ??
						"Snapshot preparation failed."}
				</Alert>
			)}
			<Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
				{model.rows.map((row, index) => (
					<ValueRangeFilterItem
						key={row.rowId}
						model={row}
						index={index}
						rowCount={model.rows.length}
						snapshotStatus={snapshotStatus}
						disabled={!isInteractive}
						onFieldChange={(field) => actions.selectField(row.rowId, field)}
						onRemove={() => actions.removeRow(row.rowId)}
						onRangeChange={(range) =>
							actions.setSelectedRange(row.rowId, range)
						}
						onMove={(targetIndex) => {
							const target = model.rows[targetIndex];
							if (target != null) {
								actions.reorderRows(row.rowId, target.rowId);
							}
						}}
					/>
				))}
				{model.rows.length === 0 && (
					<Typography color="text.secondary" sx={{ p: 2 }}>
						No histogram rows.
					</Typography>
				)}
			</Box>
		</Box>
	);
};
