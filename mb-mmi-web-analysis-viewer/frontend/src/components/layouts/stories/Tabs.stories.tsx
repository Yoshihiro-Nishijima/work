import type { Meta, StoryObj } from "@storybook/react";

import { Tabs } from "../Tabs";

const meta = {
	component: Tabs,
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
	args: {
		labels: ["Tab 1", "Tab 2", "Tab 3"],
		panels: [
			<div key={1}>Panel 1</div>,
			<div key={2}>Panel 2</div>,
			<div key={3}>Panel 3</div>,
		],
		setIdxAction: undefined,
		initIdx: 0,
		style: {},
		isCentered: true,
		tabStyle: {},
		currentIdx: undefined,
		setCurrentIdx: undefined,
		disabledIndices: [2],
	},
};
