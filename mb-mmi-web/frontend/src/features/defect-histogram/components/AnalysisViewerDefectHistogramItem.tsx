import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import type { ChartsItemContentProps } from "@mui/x-charts/ChartsTooltip";
import type { AxisConfig } from "@mui/x-charts/models";

import { useDefectHistogramCategories } from "../hooks/useDefectHistogramCategories";
import type {
	DefectHistogramField,
	DefectHistogramResult,
	ValueRangeFilterItemStatus,
} from "../types";
import { mapDefectHistogramChartData } from "../utils/mapDefectHistogram";
import { formatHistogramValue, getHistogramStep } from "../utils/rangeValues";

type Props = {
	field: DefectHistogramField;
	result: DefectHistogramResult | null;
	status: ValueRangeFilterItemStatus;
	error: string | null;
};

export const AnalysisViewerDefectHistogramItem = ({
	field,
	result,
	status,
	error,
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
			tickLabelInterval: () => false,
		},
	];

	const HistogramTooltip = ({
		itemData,
	}: ChartsItemContentProps): JSX.Element | null => {
		if (result == null) return null;
		const index = itemData.dataIndex;
		if (index == null || index < 0) return null;
		const lower = result.edges[index];
		const upper = result.edges[index + 1];
		const total = result.counts[index];
		if (lower == null || upper == null || total == null) return null;
		return (
			<Box sx={{ p: 1 }}>
				<Typography variant="caption" display="block">
					{formatHistogramValue(lower, step)} ～{" "}
					{formatHistogramValue(upper, step)}
				</Typography>
				{categories.map((category) => (
					<Typography
						key={category.categoryNo}
						variant="caption"
						display="block"
					>
						{getCategory(category.categoryNo).label}:{" "}
						{(category.counts[index] ?? 0).toLocaleString()}
					</Typography>
				))}
				<Typography variant="caption" display="block" fontWeight="bold">
					Total: {total.toLocaleString()}
				</Typography>
			</Box>
		);
	};

	if (status === "unconfigured") {
		return <Typography variant="body2">Select a histogram field.</Typography>;
	}
	if (status === "loading") {
		return (
			<Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 3 }}>
				<CircularProgress size={18} />
				<Typography variant="body2">Loading histogram...</Typography>
			</Box>
		);
	}
	if (status === "empty") {
		return <Typography sx={{ py: 3 }}>No data</Typography>;
	}
	if (status === "error") {
		return (
			<Alert severity="error">{error ?? "Histogram request failed."}</Alert>
		);
	}
	if (result == null) {
		return <Alert severity="error">Histogram result is unavailable.</Alert>;
	}

	return (
		<Box>
			<Typography variant="subtitle2">{field}</Typography>
			<BarChart
				dataset={chartData}
				xAxis={histogramXAxis}
				yAxis={[
					{
						valueFormatter: (value) => Math.round(value ?? 0).toLocaleString(),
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
				height={250}
				sx={{ minWidth: 280, width: "100%" }}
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
			<Typography variant="body2">
				Matched: {result.matchedCount.toLocaleString()} / Numeric:{" "}
				{result.numericValueCount.toLocaleString()}
			</Typography>
		</Box>
	);
};
