import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useState } from "react";

import { Toast } from "~/components/elements/Toast";
import { hasValue } from "~/utils/strUtils";

type Props = {
	message: string;
	isOpen: boolean;
	vertical: "top" | "bottom";
	horizontal: "left" | "right" | "center";
	severity: "success" | "info" | "warning" | "error";
	top?: string;
	bottom?: string;
	left?: string;
	right?: string;
	autoHideDuration?: number;
};
const ToastMock = (props: Props): JSX.Element => {
	const [isOpenToast, setIsOpenToast] = useState(true);
	useEffect(() => {
		setIsOpenToast(props.isOpen);
	}, [props.isOpen]);
	const handleToastClose = () => {
		setIsOpenToast(!props.isOpen);
	};

	const displayPosition = {
		top: hasValue(props.top) ? props.top : undefined,
		bottom: hasValue(props.bottom) ? props.bottom : undefined,
		left: hasValue(props.left) ? props.left : undefined,
		right: hasValue(props.right) ? props.right : undefined,
	};

	return (
		<Toast
			message={props.message}
			trigger={{ isOpen: isOpenToast, onClose: handleToastClose }}
			anchorOrigin={{ vertical: props.vertical, horizontal: props.horizontal }}
			severity={props.severity}
			displayPosition={displayPosition}
			autoHideDuration={(props.autoHideDuration ?? 5) * 1000}
		/>
	);
};

const meta = {
	component: ToastMock,
} satisfies Meta<typeof ToastMock>;
export default meta;
type Story = StoryObj<typeof ToastMock>;

export const Default: Story = {
	args: {
		message: "test message",
		isOpen: true,
		vertical: "top",
		horizontal: "left",
		severity: "success",
		top: "",
		bottom: "",
		left: "",
		right: "",
		autoHideDuration: 5,
	},
	argTypes: {
		message: {
			description: "表示メッセージを指定",
		},
		isOpen: {
			description: "トーストの表示・非表示を指定",
		},
		vertical: {
			control: { type: "inline-radio" },
			options: ["top", "bottom"],
			description: "垂直方向の表示基準位置を指定",
		},
		horizontal: {
			control: { type: "inline-radio" },
			options: ["left", "center", "right"],
			description: "水平方向の表示基準位置を指定",
		},
		severity: {
			control: { type: "inline-radio" },
			options: ["success", "info", "warning", "error"],
			description: `トーストの種類を指定(success, info, warning, error)。<br>
			success,info指定の場合、autoHideDuration 秒後に自動的にトーストが閉じる`,
		},
		top: {
			type: "string",
			description: `top基準位置からbottom方向にどれぐらい離して表示するかを指定 e.g. 10px <br>
			verticalでbottomを指定していた場合は無効`,
		},
		bottom: {
			type: "string",
			description: `bottom基準位置からtop方向にどれぐらい離して表示するかを指定 e.g. 10px <br>
			verticalでtopを指定していた場合は無効`,
		},
		left: {
			type: "string",
			description: `left基準位置からright方向にどれぐらい離して表示するかを指定 e.g. 10px <br>
			horizonalでrightを指定していた場合は無効`,
		},
		right: {
			type: "string",
			description: `right基準位置からleft方向にどれぐらい離して表示するかを指定 e.g. 10px <br>
			horizonalでleftを指定していた場合は無効`,
		},
		autoHideDuration: {
			type: "number",
			description: "正常トーストが自動で閉じるまでの秒数",
		},
	},
};
