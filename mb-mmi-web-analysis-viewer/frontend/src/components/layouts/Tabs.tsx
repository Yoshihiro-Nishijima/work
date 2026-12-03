import { AppBar, Box, Tabs as MUITabs, Tab } from "@mui/material";
import {
	type CSSProperties,
	type Dispatch,
	type ReactElement,
	type ReactNode,
	type SetStateAction,
	type SyntheticEvent,
	useEffect,
	useRef,
	useState,
} from "react";

interface TabPanelProps {
	children?: ReactNode;
	index: number;
	value: number;
	style: CSSProperties;
}

function TabPanel(props: TabPanelProps): JSX.Element {
	const { children, value, index, style, ...other } = props;

	if (value !== index) {
		return <div id={`simple-tabpanel-${index}`} {...other} />;
	}

	return (
		<div
			role="tabpanel"
			id={`simple-tabpanel-${index}`}
			aria-labelledby={`simple-tab-${index}`}
			style={{ ...style, display: "block" }}
			{...other}
		>
			<Box sx={{ height: "100%" }}>{children}</Box>
		</div>
	);
}

interface TabsProp {
	uiVariant?: "primary" | "inherit";
	labels: string[];
	panels: ReactElement[];
	setIdxAction?: Dispatch<SetStateAction<number>>;
	initIdx?: number;
	style?: CSSProperties;
	isCentered?: boolean;
	tabStyle?: CSSProperties;
	// タブインデクスを外部から操作する場合に指定する getter / setter
	currentIdx?: number;
	setCurrentIdx?: Dispatch<SetStateAction<number>>;
	disabledIndices?: number[];
}

const baseStyles: Record<
	string,
	// biome-ignore lint/suspicious/noExplicitAny: MUIの将来バージョンで color 系プロップに新バリエーション追加余地を残すため
	{ appBarColor: any; indicatorColor: any; textColor: any }
> = {
	primary: {
		appBarColor: "primary",
		indicatorColor: "orange",
		textColor: "inherit",
	},
	inherit: {
		appBarColor: "inherit",
		indicatorColor: "primary",
		textColor: "primary",
	},
};

function a11yProps(index: number): object {
	return {
		id: `simple-tab-${index}`,
		"aria-controls": `tabpanel-${index}`,
	};
}

export const Tabs = ({
	uiVariant = "primary",
	labels,
	panels,
	setIdxAction,
	initIdx = 0,
	style = {},
	isCentered = true,
	tabStyle = {},
	currentIdx = undefined,
	setCurrentIdx = undefined,
	disabledIndices = [],
}: TabsProp): JSX.Element => {
	const [tabIdx, setTabIdx] = useState(initIdx);
	const [renderKey, setRenderKey] = useState(0);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const variantDef = baseStyles[uiVariant] ?? baseStyles.primary;
	const handleChange = (_event: SyntheticEvent, newValue: number): void => {
		setTabIdx(newValue);
		setIdxAction?.(newValue);
		setCurrentIdx?.(newValue);
	};

	// コンテナのリサイズを検知して再レンダリングする(タブボタンの位置ズレ対策)
	useEffect(() => {
		if (!containerRef.current) return;
		const el = containerRef.current;
		const onResize = (): void => {
			setRenderKey((k) => k + 1);
		};
		let ro: ResizeObserver | null = null;
		if (typeof ResizeObserver !== "undefined") {
			ro = new ResizeObserver(onResize);
			ro.observe(el);
		} else {
			window.addEventListener("resize", onResize);
		}
		return () => {
			if (ro) {
				ro.disconnect();
			} else {
				window.removeEventListener("resize", onResize);
			}
		};
	}, []);

	return (
		<div ref={containerRef} style={{ height: "100%" }}>
			<AppBar position="static" color={variantDef.appBarColor}>
				<MUITabs
					key={renderKey}
					value={currentIdx ?? tabIdx}
					onChange={handleChange}
					TabIndicatorProps={{
						style: {
							backgroundColor: variantDef.indicatorColor,
							height: "4px",
						},
					}}
					style={tabStyle}
					textColor={variantDef.textColor}
					centered={isCentered}
					aria-label="Tabs"
				>
					{labels.map((label: string, index: number) => {
						return (
							<Tab
								key={label}
								label={label}
								disabled={disabledIndices.includes(index)}
								sx={{ textTransform: "none" }}
								{...a11yProps(index)}
							/>
						);
					})}
				</MUITabs>
			</AppBar>
			{panels.map((panel: ReactElement, index: number) => {
				return (
					<TabPanel
						key={panel.key}
						value={currentIdx ?? tabIdx}
						index={index}
						style={style}
					>
						{panel}
					</TabPanel>
				);
			})}
		</div>
	);
};
