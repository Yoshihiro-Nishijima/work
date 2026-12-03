import { Box, Typography } from "@mui/material";
import { useLayoutEffect, useRef, useState } from "react";

import { Tabs } from "~/components/layouts/Tabs";
import { useAnalysisInspectionInfo } from "~/features/analysis-viewer/map/hooks/useInspectionInfo";

type InspectionInfoKey = keyof ReturnType<
	typeof useAnalysisInspectionInfo
>["values"];

interface InfoItem {
	label: string;
	key: InspectionInfoKey;
}

interface InspectionInfoTab {
	label: string;
	items: InfoItem[];
	labelColumnWidth: number;
}

const INFO_ROW_HEIGHT = 20;
const INFO_PANEL_MIN_HEIGHT = INFO_ROW_HEIGHT * 6;
const RECIPE_INFO_FIXED_ROWS_HEIGHT = INFO_ROW_HEIGHT * 4;
const RECIPE_NAME_MIN_HEIGHT = INFO_ROW_HEIGHT * 2;
const DEFAULT_LABEL_COLUMN_WIDTH = 180;
const RECIPE_INFO_LABEL_COLUMN_WIDTH = 68;

const tabs: InspectionInfoTab[] = [
	{
		label: "Recipe情報",
		labelColumnWidth: RECIPE_INFO_LABEL_COLUMN_WIDTH,
		items: [
			{ label: "Recipe名", key: "recipeName" },
			{ label: "LotID", key: "lotId" },
			{ label: "WaferID", key: "waferId" },
			{ label: "CarrierID", key: "carrierId" },
			{ label: "棚番", key: "slotNo" },
		],
	},
	{
		label: "検査条件",
		labelColumnWidth: DEFAULT_LABEL_COLUMN_WIDTH,
		items: [
			{ label: "光学条件", key: "scanMode" },
			{ label: "Pixel Size [nm/pixel]", key: "pixelSize" },
			{ label: "Clock", key: "clock" },
			{ label: "加算数（Frame）", key: "frame" },
			{ label: "検査Die数", key: "inspectionDieCount" },
			{ label: "検査方式", key: "jobType" },
		],
	},
	{
		label: "検査結果",
		labelColumnWidth: DEFAULT_LABEL_COLUMN_WIDTH,
		items: [
			{ label: "検査時間", key: "processTime" },
			{ label: "欠陥数", key: "defectCount" },
			{ label: "欠陥Die数", key: "defectDieCount" },
			{ label: "欠陥密度 [/mm²]", key: "defectDensity" },
			{ label: "検査面積 [µm²]", key: "inspectionArea" },
			{ label: "スループット", key: "throughput" },
		],
	},
];

export const InspectionInfo = (): JSX.Element => {
	const { values } = useAnalysisInspectionInfo();
	const [tabIndex, setTabIndex] = useState(0);
	const recipeNameMeasureRef = useRef<HTMLDivElement | null>(null);
	const [infoPanelMinHeight, setInfoPanelMinHeight] = useState(
		INFO_PANEL_MIN_HEIGHT,
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: Recipe名をref経由で計測するため
	useLayoutEffect(() => {
		const measuredRecipeRowHeight = Math.max(
			RECIPE_NAME_MIN_HEIGHT,
			recipeNameMeasureRef.current?.getBoundingClientRect().height ?? 0,
		);
		const nextMinHeight = Math.max(
			INFO_PANEL_MIN_HEIGHT,
			RECIPE_INFO_FIXED_ROWS_HEIGHT + measuredRecipeRowHeight,
		);
		setInfoPanelMinHeight((current) =>
			current === nextMinHeight ? current : nextMinHeight,
		);
	}, [values.recipeName]);

	const panels = tabs.map((tab) => (
		<Box
			key={tab.label}
			data-testid="inspection-info-list"
			sx={{
				display: "grid",
				gridTemplateColumns: `${tab.labelColumnWidth}px minmax(0, 1fr)`,
				gridAutoRows: `minmax(${INFO_ROW_HEIGHT}px, auto)`,
				columnGap: 1.5,
				rowGap: 0,
				alignContent: "start",
				alignItems: "center",
				width: "100%",
				height: "auto",
				minHeight: infoPanelMinHeight,
				minWidth: 0,
				margin: 0,
				padding: 0,
			}}
		>
			{tab.items.flatMap(({ label, key }) => [
				<Box
					key={`label-${key}`}
					data-testid={`inspection-info-label-${key}`}
					sx={{
						display: "flex",
						alignItems: "center",
						height: INFO_ROW_HEIGHT,
						minWidth: 0,
						whiteSpace: "nowrap",
						overflow: "visible",
					}}
				>
					<Typography variant="caption" component="span">
						{label}
					</Typography>
				</Box>,
				<Box
					key={`value-${key}`}
					data-testid={`inspection-info-value-${key}`}
					title={values[key]}
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: "flex-end",
						height: key === "recipeName" ? "auto" : INFO_ROW_HEIGHT,
						minHeight:
							key === "recipeName" ? RECIPE_NAME_MIN_HEIGHT : undefined,
						width: "100%",
						minWidth: 0,
						overflow: key === "recipeName" ? "visible" : "hidden",
						textAlign: "right",
						whiteSpace: key === "recipeName" ? "normal" : "nowrap",
					}}
				>
					<Typography
						variant="caption"
						component="span"
						sx={{
							display: key === "recipeName" ? "block" : undefined,
							minWidth: 0,
							width: "100%",
							overflow: key === "recipeName" ? "visible" : "hidden",
							textOverflow: key === "recipeName" ? "clip" : "ellipsis",
							whiteSpace: key === "recipeName" ? "normal" : "nowrap",
							overflowWrap: key === "recipeName" ? "anywhere" : "normal",
							textAlign: "right",
						}}
					>
						{values[key]}
					</Typography>
				</Box>,
			])}
		</Box>
	));

	return (
		<Box
			data-testid="inspection-info-panel"
			sx={{
				display: "flex",
				flexDirection: "column",
				alignItems: "stretch",
				justifyContent: "flex-end",
				position: "relative",
				width: "100%",
				maxWidth: "100%",
				height: "auto",
				margin: 0,
				padding: 0,
				paddingTop: 0,
				boxSizing: "border-box",
				minWidth: 0,
				minHeight: 0,
			}}
		>
			<Box
				data-testid="inspection-info-tabs"
				sx={{
					width: "100%",
					height: "auto",
					flexShrink: 0,
					margin: 0,
					padding: 0,
					minWidth: 0,
					"& .MuiTabs-root": {
						width: "100%",
					},
					"& .MuiTabs-scroller": {
						flex: "1 1 auto",
					},
					"& .MuiTabs-flexContainer": {
						width: "100%",
					},
					"& .MuiTabs-flexContainer > .MuiTab-root": {
						boxSizing: "border-box",
						flex: "1 1 0",
					},
				}}
			>
				<Tabs
					labels={tabs.map(({ label }) => label)}
					panels={panels}
					currentIdx={tabIndex}
					setCurrentIdx={setTabIndex}
					isCentered={false}
					tabStyle={{ minHeight: 48, height: 48 }}
					style={{ overflow: "hidden" }}
				/>
			</Box>
			<Box
				ref={recipeNameMeasureRef}
				data-testid="inspection-info-recipe-measure"
				aria-hidden="true"
				sx={{
					position: "absolute",
					top: 0,
					left: 0,
					display: "grid",
					gridTemplateColumns: `${RECIPE_INFO_LABEL_COLUMN_WIDTH}px minmax(0, 1fr)`,
					gridAutoRows: `minmax(${INFO_ROW_HEIGHT}px, auto)`,
					columnGap: 1.5,
					width: "100%",
					minWidth: 0,
					height: "auto",
					visibility: "hidden",
					pointerEvents: "none",
					margin: 0,
					padding: 0,
				}}
			>
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						height: INFO_ROW_HEIGHT,
						minWidth: 0,
					}}
				>
					<Typography variant="caption" component="span">
						Recipe名
					</Typography>
				</Box>
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: "flex-end",
						height: "auto",
						minHeight: RECIPE_NAME_MIN_HEIGHT,
						width: "100%",
						minWidth: 0,
						overflow: "visible",
						textAlign: "right",
						whiteSpace: "normal",
					}}
				>
					<Typography
						variant="caption"
						component="span"
						sx={{
							display: "block",
							minWidth: 0,
							width: "100%",
							overflow: "visible",
							textOverflow: "clip",
							whiteSpace: "normal",
							overflowWrap: "anywhere",
							textAlign: "right",
						}}
					>
						{values.recipeName}
					</Typography>
				</Box>
			</Box>
		</Box>
	);
};
