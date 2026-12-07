import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
	Box,
	FormControl,
	IconButton,
	MenuItem,
	Select,
	Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import { useState } from "react";

import {
	DEFECT_HISTOGRAM_FIELDS,
	type DefectHistogramField,
	type NumericRange,
	type SnapshotPreparationStatus,
	type ValueRangeFilterItemModel,
	isDefectHistogramField,
} from "../types";
import { getHistogramValueUnit } from "../utils/rangeValues";
import { AnalysisViewerDefectHistogramItem } from "./AnalysisViewerDefectHistogramItem";
import { AnalysisViewerHistogramDetailsDialog } from "./AnalysisViewerHistogramDetailsDialog";
import { RangeSlider } from "./RangeSlider";

type Props = {
	model: ValueRangeFilterItemModel;
	index: number;
	rowCount: number;
	snapshotStatus: SnapshotPreparationStatus;
	disabled: boolean;
	onFieldChange: (field: DefectHistogramField | null) => void;
	onRemove: () => void;
	onRangeChange: (range: NumericRange) => void;
	onMove: (targetIndex: number) => void;
};

const fieldLabel = (field: DefectHistogramField): string =>
	field.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

export const ValueRangeFilterItem = ({
	model,
	index,
	rowCount,
	snapshotStatus,
	disabled,
	onFieldChange,
	onRemove,
	onRangeChange,
	onMove,
}: Props): JSX.Element => {
	const isSnapshotLoading = snapshotStatus === "preparing";
	const status = isSnapshotLoading ? "loading" : model.status;
	const valueUnit =
		model.field == null ? null : getHistogramValueUnit(model.field);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const handleFieldChange = (event: SelectChangeEvent<string>): void => {
		const value = event.target.value;
		if (value === "") {
			onFieldChange(null);
		} else if (isDefectHistogramField(value)) {
			onFieldChange(value);
		}
	};

	return (
		<Box
			component="section"
			sx={{
				borderBottom: "1px solid",
				borderColor: "divider",
				display: "flex",
				flexDirection: "column",
				gap: 1,
				p: 1.5,
			}}
		>
			<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
				<Typography variant="subtitle2">#{index + 1}</Typography>
				<FormControl size="small" sx={{ flex: 1, minWidth: 140 }}>
					<Select<string>
						value={model.field ?? ""}
						displayEmpty
						disabled={disabled}
						onChange={handleFieldChange}
						inputProps={{ "aria-label": `Histogram field ${index + 1}` }}
					>
						<MenuItem value="">
							<em>Select field</em>
						</MenuItem>
						{DEFECT_HISTOGRAM_FIELDS.map((field) => (
							<MenuItem key={field} value={field}>
								{fieldLabel(field)}
							</MenuItem>
						))}
					</Select>
				</FormControl>
				<IconButton
					size="small"
					aria-label={`Move row ${index + 1} up`}
					disabled={disabled || index === 0}
					onClick={() => onMove(index - 1)}
				>
					<ArrowUpwardIcon fontSize="small" />
				</IconButton>
				<IconButton
					size="small"
					aria-label={`Move row ${index + 1} down`}
					disabled={disabled || index === rowCount - 1}
					onClick={() => onMove(index + 1)}
				>
					<ArrowDownwardIcon fontSize="small" />
				</IconButton>
				<IconButton
					size="small"
					aria-label={`Remove row ${index + 1}`}
					disabled={disabled}
					onClick={onRemove}
				>
					<DeleteOutlineIcon fontSize="small" />
				</IconButton>
			</Box>
			{model.field != null && (
				<>
					<AnalysisViewerDefectHistogramItem
						field={model.field}
						valueUnit={valueUnit}
						result={model.result}
						status={status}
						error={model.error}
						onDetailsOpen={() => setDetailsOpen(true)}
					/>
					{status !== "loading" && status !== "empty" && (
						<RangeSlider
							dataRange={model.dataRange}
							selectedRange={model.selectedRange}
							valueUnit={valueUnit}
							disabled={disabled || status !== "ready"}
							onChange={onRangeChange}
						/>
					)}
					<AnalysisViewerHistogramDetailsDialog
						field={model.field}
						valueUnit={valueUnit}
						result={model.result}
						status={status}
						error={model.error}
						dataRange={model.dataRange}
						selectedRange={model.selectedRange}
						disabled={disabled}
						onRangeChange={onRangeChange}
						open={detailsOpen}
						onClose={() => setDetailsOpen(false)}
					/>
				</>
			)}
		</Box>
	);
};
