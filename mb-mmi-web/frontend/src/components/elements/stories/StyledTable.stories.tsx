import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentProps } from "react";

import { StyledTable } from "../StyledTable";

const dataList = [
	{ item: "Execution Date", value: 1668580200 },
	{ item: "JobType", value: "Matching" },
	{ item: "Process Time", value: "0:20:22" },
	{ item: "Images", value: 49500 },
	{ item: "Class", value: "Test-training0101" },
	{ item: "IDW", value: "STD_Ver2_W000" },
	{ item: "IDP", value: "inspection_withMMI" },
	{ item: "Recipe", value: "Recipe001-10kv-40ns" },
	{ item: "Comment", value: "model_comment" },
	{ item: "Result Name", value: "Unique001_matching" },
];

type Props = ComponentProps<typeof StyledTable>;
const MockStyledTable = (props: Props): JSX.Element => {
	return (
		<StyledTable
			dataList={dataList}
			rowHeight={props.rowHeight}
			padding={props.padding}
			fontSize={props.fontSize}
		/>
	);
};

const meta = {
	component: MockStyledTable,
} satisfies Meta<typeof StyledTable>;

export default meta;
type Story = StoryObj<typeof MockStyledTable>;

export const Default: Story = {
	args: {
		rowHeight: 20,
		padding: "6px 16px",
		fontSize: "0.75rem",
	},
};
