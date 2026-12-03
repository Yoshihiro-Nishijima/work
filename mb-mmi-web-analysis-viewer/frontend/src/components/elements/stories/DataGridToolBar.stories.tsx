import { DataGridPro, type GridColDef } from "@mui/x-data-grid-pro";
import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentProps } from "react";

import { ColumnAndFilterToolBar } from "../DataGridToolBar";

type GridValidRowModel = Record<string, unknown>;
type Props = ComponentProps<typeof ColumnAndFilterToolBar> & {
	columns: GridColDef[];
	rows: GridValidRowModel[];
};

const ColumnAndFilterToolBarMock = (props: Props): JSX.Element => {
	return (
		<DataGridPro
			columns={props.columns}
			rows={props.rows}
			columnHeaderHeight={20}
			rowHeight={20}
			slots={{ toolbar: ColumnAndFilterToolBar }}
		/>
	);
};

const meta = {
	component: ColumnAndFilterToolBarMock,
} satisfies Meta<typeof ColumnAndFilterToolBar>;
export default meta;
type Story = StoryObj<typeof ColumnAndFilterToolBarMock>;

export const Default: Story = {
	args: {
		columns: [
			{
				field: "id",
				headerName: "ID",
				hideable: false,
				type: "number",
				width: 60,
			},
			{
				field: "abnormality",
				headerName: "Abnormality",
				hideable: false,
				type: "number",
				width: 115,
			},
			{
				field: "width",
				headerName: "Width",
				type: "number",
				width: 85,
			},
			{
				field: "height",
				headerName: "Height",
				type: "number",
				width: 85,
			},
			{
				field: "gray",
				headerName: "GrayScale",
				type: "number",
				width: 105,
			},
		],
		rows: [
			{
				id: 1,
				abnormality: 8000,
				width: 40,
				height: 12,
				gray: 200,
				grayDiff: 60,
				FIELD_WITH_DYNAMIC_VALUE_OPTIONS: 1,
				caughtBy: "Black",
			},
			{
				id: 2,
				abnormality: 7000,
				width: 41,
				height: 410,
				gray: 200,
				grayDiff: 60,
				FIELD_WITH_DYNAMIC_VALUE_OPTIONS: 1,
				caughtBy: "Black",
			},
			{
				id: 3,
				abnormality: 6000,
				width: 42,
				height: 50,
				gray: 200,
				grayDiff: 60,
				FIELD_WITH_DYNAMIC_VALUE_OPTIONS: 1,
				caughtBy: "Black",
			},
			{
				id: 4,
				abnormality: 5000,
				width: 43,
				height: 760,
				gray: 200,
				grayDiff: 60,
				FIELD_WITH_DYNAMIC_VALUE_OPTIONS: 1,
				caughtBy: "Black",
			},
			{
				id: 5,
				abnormality: 4000,
				width: 44,
				height: 220,
				gray: 200,
				grayDiff: 60,
				FIELD_WITH_DYNAMIC_VALUE_OPTIONS: 1,
				caughtBy: "Black",
			},
		],
	},
};
