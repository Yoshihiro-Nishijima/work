import { Stack, TextField } from "@mui/material";
import type { GridFilterItem, GridFilterOperator } from "@mui/x-data-grid-pro";
import { useState } from "react";
import { Select } from "~/components/elements/Select";

const UNIT_MULTIPLIERS: Record<string, number> = {
	KB: 1024,
	MB: 1024 ** 2,
	GB: 1024 ** 3,
	TB: 1024 ** 4,
};

const UNITS = ["KB", "MB", "GB", "TB"] as const;
type Unit = (typeof UNITS)[number];

const parseInputValue = (value: string): { num: string; unit: Unit } => {
	if (value == null || value === "") return { num: "", unit: "KB" };
	const parts = value.split(" ");
	if (parts.length === 2 && UNITS.includes(parts[1] as Unit)) {
		return { num: parts[0], unit: parts[1] as Unit };
	}
	return { num: value, unit: "KB" };
};

const formatInputValue = (num: string, unit: Unit): string => {
	if (num === "") return "";
	return `${num} ${unit}`;
};

const createComparisonOperator = (
	label: string,
	value: string,
): GridFilterOperator => ({
	label,
	value,
	getApplyFilterFn: () => null,
	InputComponent: ({ item, applyValue }) => {
		const { num: initialNum, unit: initialUnit } = parseInputValue(item.value);
		const [num, setNum] = useState<number | undefined>(
			initialNum === "" ? undefined : Number.parseFloat(initialNum),
		);
		const [unit, setUnit] = useState<Unit>(initialUnit);

		const handleNumChange = (event: React.ChangeEvent<HTMLInputElement>) => {
			const value = event.target.value;
			const parsedValue = value === "" ? undefined : Number.parseFloat(value);
			setNum(parsedValue);

			if (value === "" || Number.isNaN(parsedValue) || parsedValue == null) {
				applyValue({ ...item, value: "" });
				return;
			}

			applyValue({
				...item,
				value: formatInputValue(String(parsedValue), unit),
			});
		};

		const handleUnitChange = (newUnit: string) => {
			setUnit(newUnit as Unit);

			if (num == null) return;

			applyValue({
				...item,
				value: formatInputValue(String(num), newUnit as Unit),
			});
		};

		return (
			<Stack
				direction="row"
				sx={{ width: "100%" }}
				alignItems="center"
				spacing={1}
			>
				<TextField
					label="Value"
					placeholder="Filter value"
					variant="standard"
					type="number"
					value={num ?? ""}
					onChange={handleNumChange}
					autoFocus
					inputProps={{
						step: 0.01,
					}}
					sx={{ width: 120 }}
				/>
				<Select
					item={unit}
					setItem={handleUnitChange}
					selectOptions={[...UNITS]}
					label="Unit"
					sx={{ width: 60 }}
				/>
			</Stack>
		);
	},
});

const createEmptyOperator = (
	label: string,
	value: string,
): GridFilterOperator => ({
	label,
	value,
	getApplyFilterFn: () => null,
	InputComponent: () => null,
});

export const sizeFilterOperators: GridFilterOperator[] = [
	createComparisonOperator("=", "="),
	createComparisonOperator("!=", "!="),
	createComparisonOperator("<", "<"),
	createComparisonOperator("<=", "<="),
	createComparisonOperator(">", ">"),
	createComparisonOperator(">=", ">="),
	createEmptyOperator("is empty", "isEmpty"),
	createEmptyOperator("is not empty", "isNotEmpty"),
];

export const convertSizeFilterItem = (item: GridFilterItem): GridFilterItem => {
	if (typeof item.value !== "string" || item.value === "") {
		return item;
	}

	const { num, unit } = parseInputValue(item.value);
	const parsedNum = Number.parseFloat(num);

	if (Number.isNaN(parsedNum)) {
		return item;
	}

	const bytes = Math.floor(parsedNum * UNIT_MULTIPLIERS[unit]);

	return {
		...item,
		value: String(bytes),
	};
};
