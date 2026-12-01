import { Button } from "@mui/material";
import { forwardRef } from "react";

type SecondaryProps = Omit<
	import("react").ComponentProps<typeof Button>,
	"variant"
> & {
	children: import("react").ReactNode;
};

/**
 * SecondaryButton
 *
 * 用途:
 * - ダイアログやフォームの補助的なアクション（キャンセル、閉じる、戻るなど）に使用。
 * - 主アクションほど目立たせたくない場合に使用。
 *
 * 補足:
 * - ダイアログ内の配置: 補助アクションはダイアログの左側に配置（Secondary は左側）。
 */
const SecondaryButton = forwardRef<HTMLButtonElement, SecondaryProps>(
	({ children, ...rest }, ref) => (
		<Button ref={ref} variant="text" {...rest}>
			{children}
		</Button>
	),
);

export default SecondaryButton;
