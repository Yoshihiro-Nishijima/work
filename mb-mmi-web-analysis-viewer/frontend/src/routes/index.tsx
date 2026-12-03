import { ThemeProvider, createTheme } from "@mui/material";
import type { } from "@mui/x-data-grid-pro/themeAugmentation";
import { Suspense, lazy } from "react";
import {
	ADC_ANNOTATION_VIEWER_PATH,
	AI_TRAINING_VIEWER_PATH,
	ANALYSIS_VIEWER_PATH,
	INTEGRATED_VIEWER_PATH,
	LOGIN_PATH,
	PROGRESS_MONITOR_PATH,
	RESULT_VIEWER_PATH,
	SEGMENTATION_PATH,
	TEST_RUN_PATH,
	VIEW_SFOV_PATH,
} from "~/config";
import { useLoginedUser } from "~/features/users/hooks/useLoginedUser";
import { getRouteBasePath } from "~/utils/urlUtils";
const Management = lazy(
	async () => await import("~/features/misc/layouts/Management"),
);
const ResultViewer = lazy(
	async () => await import("~/features/misc/layouts/ResultViewer"),
);
const TestRun = lazy(
	async () => await import("~/features/misc/layouts/TestRun"),
);
const ProgressMonitor = lazy(
	async () => await import("~/features/misc/layouts/ProgressMonitor"),
);
const Segmentation = lazy(
	async () => await import("~/features/misc/layouts/Segmentation"),
);
const SFovView = lazy(
	async () => await import("~/features/misc/layouts/SFovView"),
);
const IntegratedViewer = lazy(
	async () => await import("~/features/misc/layouts/IntegratedViewer"),
);
const AnalysisViewer = lazy(
	async () =>
		await import("~/features/analysis-viewer/layouts/AnalysisViewer"),
);
const LoginView = lazy(
	async () => await import("~/features/misc/layouts/LoginView"),
);
const AiTraining = lazy(
	async () => await import("~/features/misc/layouts/AiTraining"),
);
const ADCAnnotation = lazy(
	async () => await import("~/features/misc/layouts/ADCAnnotation"),
);

// App全体のTheme定義(StoryBookから参照できろようにでexport)
export const mmiTheme = createTheme({
	// フォントサイズは小さめ
	typography: {
		fontSize: 12,
	},
	components: {
		// 各種テキストフィールド、セレクトボックス等の入力フォームは下線のみのデザインにする
		MuiTextField: {
			defaultProps: {
				variant: "standard",
			},
		},
		MuiSelect: {
			defaultProps: {
				variant: "standard",
			},
		},
		MuiToggleButton: {
			styleOverrides: {
				root: {
					"&.Mui-disabled": {
						color: "gray",
						backgroundColor: "lightgray",
					},
				},
			},
		},
		// DataGrid のフォントサイズ
		MuiDataGrid: {
			styleOverrides: {
				root: {
					fontSize: "12px",
				},
			},
		},
	},
});



const routeComponentMap: Record<string, JSX.Element> = {
	"/": <Management />,
	[RESULT_VIEWER_PATH]: <ResultViewer />,
	[TEST_RUN_PATH]: <TestRun />,
	[PROGRESS_MONITOR_PATH]: <ProgressMonitor />,
	[SEGMENTATION_PATH]: <Segmentation />,
	[VIEW_SFOV_PATH]: <SFovView />,
	[INTEGRATED_VIEWER_PATH]: <IntegratedViewer />,
	[ANALYSIS_VIEWER_PATH]: <AnalysisViewer />,
	[LOGIN_PATH]: <LoginView />,
	[AI_TRAINING_VIEWER_PATH]: <AiTraining />,
	[ADC_ANNOTATION_VIEWER_PATH]: <ADCAnnotation />,
};

/**
 *  Appルート定義
 */
export const AppRoutes = (): JSX.Element => {
	// routerを使わずにURLパスから該当する画面コンポーネントを呼ぶ
	const routeBasePath = getRouteBasePath();
	const element = routeComponentMap[routeBasePath];
	if (element == null) {
		// 定義されていないパスの場合はルートにリダイレクト
		window.location.replace("/");
		return <></>;
	}

	// ログイン画面表示以外はログイン中ユーザ情報を取得
	const { loginedUser, setLoginedUser } = useLoginedUser();
	if (routeBasePath !== LOGIN_PATH && loginedUser == null) {
		setLoginedUser();
		return <></>;
	}
	return (
		<ThemeProvider theme={mmiTheme}>
			<Suspense>{element}</Suspense>
		</ThemeProvider>
	);
};
