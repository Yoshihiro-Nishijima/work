import {
	Box,
	InputAdornment,
	Slider,
	TextField,
	Typography,
} from "@mui/material";
import { useEffect, useState } from "react";

import type {
	HistogramValueUnit,
	NumericRange,
} from "../types/analysisViewerHistogram";
import {
	formatHistogramValueWithUnit,
	getHistogramStep,
	snapHistogramInput,
} from "../utils/rangeValues";

type Props = {
	dataRange: NumericRange | null;
	selectedRange: NumericRange | null;
	valueUnit: HistogramValueUnit;
	disabled: boolean;
	onChange: (range: NumericRange) => void;
};

export const RangeSlider = ({
	dataRange,
	selectedRange,
	valueUnit,
	disabled,
	onChange,
}: Props): JSX.Element => {
	const [lowerInput, setLowerInput] = useState(
		selectedRange?.lower.toString() ?? "",
	);
	const [upperInput, setUpperInput] = useState(
		selectedRange?.upper.toString() ?? "",
	);

	useEffect(() => {
		setLowerInput(selectedRange?.lower.toString() ?? "");
		setUpperInput(selectedRange?.upper.toString() ?? "");
	}, [selectedRange?.lower, selectedRange?.upper]);

	if (dataRange == null || selectedRange == null) {
		return <Typography variant="caption">Range unavailable</Typography>;
	}

	const minimum = dataRange.lower;
	const sliderMaximum =
		dataRange.lower === dataRange.upper ? dataRange.upper + 1 : dataRange.upper;
	const step = getHistogramStep(minimum, sliderMaximum);
	const isFixedRange = dataRange.lower === dataRange.upper;
	const isDisabled = disabled || isFixedRange;
	const lower = Math.max(
		minimum,
		Math.min(selectedRange.lower, dataRange.upper),
	);
	const upper = Math.max(lower, Math.min(selectedRange.upper, dataRange.upper));
	const value: [number, number] = [lower, upper];

	const commitEndpoint = (endpoint: "lower" | "upper"): void => {
		const input = endpoint === "lower" ? lowerInput : upperInput;
		const snapped = snapHistogramInput(input, minimum, dataRange.upper, step);
		if (snapped == null) {
			if (endpoint === "lower") setLowerInput(value[0].toString());
			else setUpperInput(value[1].toString());
			return;
		}

		if (endpoint === "lower") {
			if (snapped > value[1]) {
				setLowerInput(value[0].toString());
				return;
			}
			setLowerInput(snapped.toString());
			onChange({ lower: snapped, upper: value[1] });
		} else {
			if (snapped < value[0]) {
				setUpperInput(value[1].toString());
				return;
			}
			setUpperInput(snapped.toString());
			onChange({ lower: value[0], upper: snapped });
		}
	};

	return (
		<Box sx={{ px: 1, py: 0.5 }}>
			<Slider
				getAriaLabel={(index) =>
					index === 0 ? "Minimum histogram value" : "Maximum histogram value"
				}
				disabled={isDisabled}
				min={minimum}
				max={sliderMaximum}
				step={step}
				value={value}
				valueLabelDisplay="auto"
				valueLabelFormat={(rangeValue) =>
					formatHistogramValueWithUnit(rangeValue, step, valueUnit)
				}
				onChange={(_, nextValue) => {
					if (
						Array.isArray(nextValue) &&
						nextValue.length === 2 &&
						typeof nextValue[0] === "number" &&
						typeof nextValue[1] === "number"
					) {
						onChange({ lower: nextValue[0], upper: nextValue[1] });
					}
				}}
			/>
			<Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
				<TextField
					label="Lower"
					type="number"
					size="small"
					disabled={isDisabled}
					value={lowerInput}
					InputProps={{
						endAdornment:
							valueUnit == null ? undefined : (
								<InputAdornment position="end">{valueUnit}</InputAdornment>
							),
					}}
					inputProps={{ min: minimum, max: value[1], step }}
					onChange={(event) => setLowerInput(event.target.value)}
					onBlur={() => commitEndpoint("lower")}
				/>
				<Typography variant="body2">to</Typography>
				<TextField
					label="Upper"
					type="number"
					size="small"
					disabled={isDisabled}
					value={upperInput}
					InputProps={{
						endAdornment:
							valueUnit == null ? undefined : (
								<InputAdornment position="end">{valueUnit}</InputAdornment>
							),
					}}
					inputProps={{ min: value[0], max: dataRange.upper, step }}
					onChange={(event) => setUpperInput(event.target.value)}
					onBlur={() => commitEndpoint("upper")}
				/>
			</Box>
		</Box>
	);
};
