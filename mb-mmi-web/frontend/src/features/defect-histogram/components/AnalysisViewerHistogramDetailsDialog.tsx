import {
	Alert,
	Box,
	CircularProgress,
	Dialog,
	DialogContent,
	DialogTitle,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import type { ChartsItemContentProps } from "@mui/x-charts/ChartsTooltip";
import type { AxisConfig } from "@mui/x-charts/models";

import { useDefectHistogramCategories } from "../hooks/useDefectHistogramCategories";
import type {
	DefectHistogramField,
	DefectHistogramResult,
	HistogramValueUnit,
	NumericRange,
	ValueRangeFilterItemStatus,
} from "../types";
import { mapDefectHistogramChartData } from "../utils/mapDefectHistogram";
import {
	formatHistogramValueWithUnit,
	getHistogramStep,
	histogramPercent,
} from "../utils/rangeValues";
import { AnalysisViewerHistogramTooltipContent } from "./AnalysisViewerDefectHistogramItem";
import { RangeSlider } from "./RangeSlider";

type Props = {
	field: DefectHistogramField;
	valueUnit: HistogramValueUnit;
	result: DefectHistogramResult | null;
	status: ValueRangeFilterItemStatus;
	error: string | null;
	dataRange: NumericRange | null;
	selectedRange: NumericRange | null;
	disabled: boolean;
	onRangeChange: (range: NumericRange) => void;
	open: boolean;
	onClose: () => void;
};

const fieldLabel = (field: DefectHistogramField): string =>
	field.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

const formatPercentage = (count: number, total: number): string => {
	const percentage = histogramPercent(count, total);
	return count > 0 && percentage < 0.1 ? "<0.1%" : `${percentage.toFixed(1)}%`;
};

export const AnalysisViewerHistogramDetailsDialog = ({
	field,
	valueUnit,
	result,
	status,
	error,
	dataRange,
	selectedRange,
	disabled,
	onRangeChange,
	open,
	onClose,
}: Props): JSX.Element => {
	const { getCategory } = useDefectHistogramCategories();
	const categories =
		result == null
			? []
			: [...result.categories].sort(
					(left, right) =>
						getCategory(left.categoryNo).order -
						getCategory(right.categoryNo).order,
				);
	const minimum = result?.dataMin ?? 0;
	const maximum =
		result?.dataMin === result?.dataMax ? minimum + 1 : (result?.dataMax ?? 1);
	const step = getHistogramStep(minimum, maximum);
	const chartData = result == null ? [] : mapDefectHistogramChartData(result);
	const xAxis: Omit<AxisConfig<"band">, "id">[] = [
		{
			dataKey: "bin",
			scaleType: "band",
			categoryGapRatio: 0,
			disableLine: true,
			disableTicks: true,
			tickSize: 0,
			tickLabelStyle: { display: "none" },
			slotProps: {
				axisLine: { style: { display: "none" } },
				axisTick: { style: { display: "none" } },
				axisTickLabel: { style: { display: "none" } },
			},
		},
	];
	const Tooltip = ({
		itemData,
	}: ChartsItemContentProps): JSX.Element | null => {
		if (result == null) return null;
		const index = itemData.dataIndex;
		if (index == null || index < 0) return null;
		return (
			<AnalysisViewerHistogramTooltipContent
				result={result}
				categories={categories}
				getCategoryLabel={(categoryNo) => getCategory(categoryNo).label}
				index={index}
				step={step}
				valueUnit={valueUnit}
			/>
		);
	};

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="xl">
			<DialogTitle>Histogram details: {fieldLabel(field)}</DialogTitle>
			<DialogContent dividers>
				{status === "loading" ? (
					<Stack direction="row" alignItems="center" spacing={1} sx={{ py: 3 }}>
						<CircularProgress size={18} />
						<Typography>Loading histogram...</Typography>
					</Stack>
				) : status === "empty" ? (
					<Typography sx={{ py: 3 }}>No matching values.</Typography>
				) : status === "error" ? (
					<Alert severity="error">{error ?? "Histogram request failed."}</Alert>
				) : result == null ? (
					<Alert severity="error">Histogram result is unavailable.</Alert>
				) : (
					<Stack spacing={2}>
						<BarChart
							dataset={chartData}
							xAxis={xAxis}
							yAxis={[
								{
									valueFormatter: (value) =>
										Math.round(value ?? 0).toLocaleString(),
								},
							]}
							series={
								result.categories.length === 0
									? [{ dataKey: "total", label: "Defects" }]
									: categories.map((category) => ({
											dataKey: `category-${category.categoryNo}`,
											label: getCategory(category.categoryNo).label,
											stack: "categories",
											color: getCategory(category.categoryNo).color,
										}))
							}
							tooltip={{ trigger: "item" }}
							slots={{ itemContent: Tooltip }}
							slotProps={{ legend: { hidden: true } }}
							margin={{ top: 16, right: 12, bottom: 8, left: 88 }}
							height={360}
							sx={{
								minWidth: 320,
								width: "100%",
								"& .MuiChartsAxis-directionX .MuiChartsAxis-line, & .MuiChartsAxis-directionX .MuiChartsAxis-tick, & .MuiChartsAxis-directionX .MuiChartsAxis-tickLabel":
									{ display: "none" },
							}}
						/>
						{dataRange != null && selectedRange != null && (
							<Box>
								<Typography variant="subtitle2" sx={{ px: 1 }}>
									Selected range
								</Typography>
								<RangeSlider
									dataRange={dataRange}
									selectedRange={selectedRange}
									valueUnit={valueUnit}
									disabled={disabled || status !== "ready"}
									onChange={onRangeChange}
								/>
							</Box>
						)}
						<TableContainer sx={{ maxHeight: 420 }}>
							<Table
								size="small"
								stickyHeader
								aria-label="Histogram bin details"
							>
								<TableHead>
									<TableRow>
										<TableCell>Bin range</TableCell>
										<TableCell align="right">Total</TableCell>
										{categories.map((category) => (
											<TableCell
												key={category.categoryNo}
												align="right"
												sx={{ whiteSpace: "nowrap" }}
											>
												{getCategory(category.categoryNo).label}
											</TableCell>
										))}
									</TableRow>
								</TableHead>
								<TableBody>
									{result.counts.map((total, index) => {
										const lower = result.edges[index];
										const upper = result.edges[index + 1];
										if (lower == null || upper == null) return null;
										return (
											<TableRow key={`${lower}-${upper}`}>
												<TableCell sx={{ whiteSpace: "nowrap" }}>
													{formatHistogramValueWithUnit(lower, step, valueUnit)}{" "}
													～{" "}
													{formatHistogramValueWithUnit(upper, step, valueUnit)}
												</TableCell>
												<TableCell align="right">
													{total.toLocaleString()}
												</TableCell>
												{categories.map((category) => {
													const count = category.counts[index] ?? 0;
													return (
														<TableCell
															key={category.categoryNo}
															align="right"
															sx={{ whiteSpace: "nowrap" }}
														>
															{count.toLocaleString()} (
															{formatPercentage(count, total)})
														</TableCell>
													);
												})}
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</TableContainer>
					</Stack>
				)}
			</DialogContent>
		</Dialog>
	);
};
