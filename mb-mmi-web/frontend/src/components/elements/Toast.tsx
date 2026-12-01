import {
	Alert,
	type AlertColor,
	Snackbar,
	type SnackbarClasses,
	type SnackbarOrigin,
	type Theme,
	ThemeProvider,
	createTheme,
} from "@mui/material";
import type { OverridesStyleRules } from "@mui/material/styles/overrides";
import { hasValue, isEmpty } from "~/utils/strUtils";
import { SlideTransition } from "./SlideTransition";

//Toastのopen/closeトリガー
interface ToastTrigger {
	isOpen: boolean;
	onClose: () => void;
}

// 表示位置調整用マージン(Style指定時と同様の文字列指定)
interface AnchorOriginStyle {
	top?: string;
	bottom?: string;
	left?: string;
	right?: string;
}

interface ToastProp {
	message: string;
	trigger: ToastTrigger;
	anchorOrigin: SnackbarOrigin;
	severity?: AlertColor;
	displayPosition?: AnchorOriginStyle;
	autoHideDuration?: number;
}

// 成功表示時のトースト表示時間[ms]
const HIDE_DURATION_MSEC = 5_000;

/**
 * トースト表示位置調整Style補完
 * @param anchorOrigin 基本表示位置
 * @param displayPosition 表示位置調整用マージン
 * anchorOrigin で指定されていない方向が指定されていた場合はanchorOrigin の意味が分からなくなるので無視.
 * top/bottom, left/rightの片方が指定されてたらもう片方はautoとする.
 * @returns
 */
const complementPositionStyle = (
	anchorOrigin: SnackbarOrigin,
	displayPosition: AnchorOriginStyle,
): AnchorOriginStyle => {
	const position: AnchorOriginStyle = {
		top: undefined,
		bottom: undefined,
		right: undefined,
		left: undefined,
	};

	if (anchorOrigin.vertical === "top" && hasValue(displayPosition.top)) {
		position.top = displayPosition.top;
		position.bottom = "auto";
	} else if (
		anchorOrigin.vertical === "bottom" &&
		hasValue(displayPosition.bottom)
	) {
		position.top = "auto";
		position.bottom = displayPosition.bottom;
	}
	// horizonal が center 指定の場合は指定通りに調整(left優先)
	if (anchorOrigin.horizontal !== "right" && hasValue(displayPosition.left)) {
		position.left = displayPosition.left;
		position.right = "auto";
	} else if (
		anchorOrigin.horizontal !== "left" &&
		hasValue(displayPosition.right)
	) {
		position.left = "auto";
		position.right = displayPosition.right;
	}
	return position;
};

// トースト表示位置調整用Theme生成
const generateAnchorOriginStyle = (
	anchorOrigin: SnackbarOrigin,
	displayPosition?: AnchorOriginStyle,
): Partial<
	OverridesStyleRules<
		keyof SnackbarClasses,
		"MuiSnackbar",
		Omit<Theme, "components">
	>
> => {
	// 調整不要
	if (
		displayPosition == null ||
		(isEmpty(displayPosition.top) &&
			isEmpty(displayPosition.bottom) &&
			isEmpty(displayPosition.left) &&
			isEmpty(displayPosition.right))
	) {
		return {};
	}

	// 調整位置が未指定の場合は auto 指定(しないと崩れる場合がある)
	// top/bottomの設定
	const positions = complementPositionStyle(anchorOrigin, displayPosition);

	if (anchorOrigin.vertical === "top") {
		if (anchorOrigin.horizontal === "left") {
			return {
				anchorOriginTopLeft: { "@media (min-width: 600px)": positions },
			};
		}
		if (anchorOrigin.horizontal === "center") {
			return {
				anchorOriginTopCenter: { "@media (min-width: 600px)": positions },
			};
		}
		if (anchorOrigin.horizontal === "right") {
			return {
				anchorOriginTopRight: { "@media (min-width: 600px)": positions },
			};
		}
	}
	if (anchorOrigin.vertical === "bottom") {
		if (anchorOrigin.horizontal === "left") {
			return {
				anchorOriginBottomLeft: { "@media (min-width: 600px)": positions },
			};
		}
		if (anchorOrigin.horizontal === "center") {
			return {
				anchorOriginBottomCenter: { "@media (min-width: 600px)": positions },
			};
		}
		if (anchorOrigin.horizontal === "right") {
			return {
				anchorOriginBottomRight: { "@media (min-width: 600px)": positions },
			};
		}
	}
	// 指定の組み合わせ不備
	// (パラメータはUNION型定数なので通常ここにくることはない)
	return {};
};

/**
 * Toastメッセージコンポーネント
 */
export const Toast = ({
	message,
	trigger,
	anchorOrigin,
	severity = "success",
	displayPosition,
	autoHideDuration = HIDE_DURATION_MSEC,
}: ToastProp): JSX.Element => {
	// 位置調整用Theme生成
	const snackBarTheme = createTheme({
		components: {
			MuiSnackbar: {
				styleOverrides: generateAnchorOriginStyle(
					anchorOrigin,
					displayPosition,
				),
			},
		},
	});
	const isAutoHide = severity === "success" || severity === "info";

	return (
		<>
			<ThemeProvider theme={snackBarTheme}>
				<Snackbar
					autoHideDuration={isAutoHide ? autoHideDuration : null}
					anchorOrigin={anchorOrigin}
					open={trigger.isOpen}
					onClose={trigger.onClose}
					TransitionComponent={SlideTransition}
					style={{ height: "auto", whiteSpace: "pre-line" }}
				>
					<Alert
						onClose={trigger.onClose}
						severity={severity}
						sx={{ width: "100%" }}
					>
						{message}
					</Alert>
				</Snackbar>
			</ThemeProvider>
		</>
	);
};
