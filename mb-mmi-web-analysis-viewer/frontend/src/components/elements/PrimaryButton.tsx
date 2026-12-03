import { LoadingButton } from "@mui/lab";
import { forwardRef } from "react";

type PrimaryProps = Omit<
	import("react").ComponentProps<typeof LoadingButton>,
	"variant"
> & {
	children: import("react").ReactNode;
};

/**
 * PrimaryButton
 *
 * 用途:
 * - ダイアログやフォームの主要アクション（保存・適用など）に使用。
 * - 視覚的に目立たせたいアクション（ユーザーが最も実行する・重要な操作）に使用。
 *
 * 補足:
 * - ダイアログ内の配置: 主要アクションはダイアログの右側に配置（Primary は右側）。
 */
const PrimaryButton = forwardRef<HTMLButtonElement, PrimaryProps>(
	({ children, ...rest }, ref) => (
		<LoadingButton ref={ref} variant="contained" {...rest}>
			{children}
		</LoadingButton>
	),
);

export default PrimaryButton;
