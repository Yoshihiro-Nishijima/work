import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import {
	Alert,
	Box,
	CircularProgress,
	IconButton,
	Stack,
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
	ValueRangeFilterItemStatus,
} from "../types";
import { mapDefectHistogramChartData } from "../utils/mapDefectHistogram";
import {
	formatHistogramValueWithUnit,
	getHistogramStep,
	histogramPercent,
} from "../utils/rangeValues";

type TooltipContentProps = {
	result: DefectHistogramResult;
	categories: DefectHistogramResult["categories"];
	getCategoryLabel: (categoryNo: number) => string;
	index: number;
	step: number;
	valueUnit: HistogramValueUnit;
};

export const AnalysisViewerHistogramTooltipContent = ({
	result,
	categories,
	getCategoryLabel,
	index,
	step,
	valueUnit,
}: TooltipContentProps): JSX.Element | null => {
	const lower = result.edges[index];
	const upper = result.edges[index + 1];
	const total = result.counts[index];
	if (lower == null || upper == null || total == null) return null;
	const categoryCounts = categories.flatMap((category) => {
		const count = category.counts[index] ?? 0;
		return count > 0 ? [{ category, count }] : [];
	});

	return (
		<Box sx={{ p: 1 }}>
			<Typography variant="caption" display="block">
				{formatHistogramValueWithUnit(lower, step, valueUnit)} ～{" "}
				{formatHistogramValueWithUnit(upper, step, valueUnit)}
			</Typography>
			<Typography variant="caption" display="block" fontWeight="bold">
				Total: {total.toLocaleString()}
			</Typography>
			{categoryCounts.map(({ category, count }) => {
				const percentage = histogramPercent(count, total);
				const formattedPercentage =
					percentage < 0.1 ? "<0.1%" : `${percentage.toFixed(1)}%`;
				return (
					<Typography
						key={category.categoryNo}
						variant="caption"
						display="block"
					>
						{getCategoryLabel(category.categoryNo)}: {count.toLocaleString()} (
						{formattedPercentage})
					</Typography>
				);
			})}
		</Box>
	);
};

type Props = {
	field: DefectHistogramField;
	valueUnit: HistogramValueUnit;
	result: DefectHistogramResult | null;
	status: ValueRangeFilterItemStatus;
	error: string | null;
	onDetailsOpen: () => void;
};

export const AnalysisViewerDefectHistogramItem = ({
	field,
	valueUnit,
	result,
	status,
	error,
	onDetailsOpen,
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
	const histogramXAxis: Omit<AxisConfig<"band">, "id">[] = [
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

	const HistogramTooltip = ({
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
		<Box>
			<Stack direction="row" alignItems="center" sx={{ minHeight: 36 }}>
				{status === "ready" && result != null && (
					<Typography variant="body2" sx={{ flex: 1, pb: 0.5 }}>
						{result.numericValueCount.toLocaleString()} value(s).
					</Typography>
				)}
				<IconButton
					size="small"
					aria-label={`Open ${field} histogram details`}
					title="Histogram details"
					onClick={onDetailsOpen}
					sx={{ ml: "auto" }}
				>
					<InfoOutlinedIcon fontSize="small" />
				</IconButton>
			</Stack>
			{status === "loading" ? (
				<Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 3 }}>
					<CircularProgress size={18} />
					<Typography variant="body2">Loading histogram...</Typography>
				</Box>
			) : status === "empty" ? (
				<Typography sx={{ py: 3 }}>No matching values.</Typography>
			) : status === "error" ? (
				<Alert severity="error">{error ?? "Histogram request failed."}</Alert>
			) : result == null ? (
				<Alert severity="error">Histogram result is unavailable.</Alert>
			) : (
				<>
					<BarChart
						dataset={chartData}
						xAxis={histogramXAxis}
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
						slots={{ itemContent: HistogramTooltip }}
						slotProps={{ legend: { hidden: true } }}
						margin={{ top: 16, right: 12, bottom: 8, left: 88 }}
						height={250}
						sx={{
							minWidth: 280,
							width: "100%",
							"& .MuiChartsAxis-directionX .MuiChartsAxis-line, & .MuiChartsAxis-directionX .MuiChartsAxis-tick, & .MuiChartsAxis-directionX .MuiChartsAxis-tickLabel":
								{ display: "none" },
						}}
					/>
					<Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", pb: 1 }}>
						{categories.length === 0 ? (
							<Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
								<Box
									aria-hidden
									sx={{
										width: 10,
										height: 10,
										backgroundColor: "primary.main",
									}}
								/>
								<Typography variant="caption">Defects</Typography>
							</Box>
						) : (
							categories.map((category) => (
								<Box
									key={category.categoryNo}
									sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
								>
									<Box
										aria-hidden
										sx={{
											width: 10,
											height: 10,
											backgroundColor: getCategory(category.categoryNo).color,
										}}
									/>
									<Typography variant="caption">
										{getCategory(category.categoryNo).label}
									</Typography>
								</Box>
							))
						)}
					</Box>
				</>
			)}
		</Box>
	);
};
