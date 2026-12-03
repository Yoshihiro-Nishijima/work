/**
 * 各種設定値
 */
// MUI-X のライセンスキー
// ローカルファイル .env に定義する. .env は gitリポジトリ等には登録しないこと.
export const MUIX_LICENSE_KEY: string =
	import.meta.env.VITE_MUIX_LICENSE_KEY ?? "xxxx";

//MB-MMI バージョン
export const MB_MMI_VERSION: string = import.meta.env.VITE_MB_MMI_VERSION;

// コピーライト
export const MB_MMI_COPYRIGHT: string = import.meta.env.VITE_MB_MMI_COPYRIGHT;

// 自サーバのスキーマ＋ドメイン名
export const DOMAIN_HOST = `http://${location.host}`;
// APIサーバのスキーマ＋ドメイン名
export const DOMAIN_API = DOMAIN_HOST;
// APIサーバURL
export const API_URL = `${DOMAIN_API}/api`;

// 画像表示画面URL (SHOW IMAGEボタン押下時に開く)
export const PROGRESS_MONITOR_PATH = "/progress-monitor";
export const PROGRESS_MONITOR_URL = `${DOMAIN_HOST}${PROGRESS_MONITOR_PATH}/`;

// JobProgressMonitor 更新間隔[msec]
export const JOBPROGRESS_SHOW_INTERVAL = 3_000;

// TrainingProgressMonitor 更新間隔[msec]
export const TRAININGPROGRESS_SHOW_INTERVAL = 10_000;

// DeleteProgressMonitor 更新間隔[msec]
export const DELETEPROGRESS_SHOW_INTERVAL = 3_000;

// HDD Available 更新間隔[msec]
export const DISK_AVAILABLE_SHOW_INTERVAL = 180_000;

// ResultViewer画面URL
export const RESULT_VIEWER_PATH = "/results";
export const getResultViewerURL = (resultName: string): string =>
	`${DOMAIN_HOST}${RESULT_VIEWER_PATH}/${resultName}`;

// CaptureRateCalculator画面URL
export const CAPTURE_RATE_CALCULATOR_PATH = "/capture-rate-calculator";
export const getCaptureRateCalcURL = (resultName: string): string =>
	`${DOMAIN_HOST}${CAPTURE_RATE_CALCULATOR_PATH}/${resultName}`;

// View sFOV Image 画面URL
export const VIEW_SFOV_PATH = "/SFovView";
export const getSFovImageURL = (
	toolData: string,
	mFovNo: number,
	sFovNo: number,
): string => `${DOMAIN_HOST}${VIEW_SFOV_PATH}/${toolData}/${mFovNo}/${sFovNo}`;

// TestRun画面URL
export const TEST_RUN_PATH = "/test-run";
export const getTestRunURL = (
	resultName: string,
	mFovNo: number,
	sFovNo: number,
): string => `${DOMAIN_HOST}${TEST_RUN_PATH}/${resultName}/${mFovNo}-${sFovNo}`;

// Segmentation画面URL
export const SEGMENTATION_PATH = "/segmentation";
export const getSegmentationURL = (modelName: string): string =>
	`${DOMAIN_HOST}${SEGMENTATION_PATH}/${modelName}`;

// 統合Viewer画面URL
export const INTEGRATED_VIEWER_PATH = "/integrated-viewer";
export const getIntegratedViewerURL = (resultName: string): string =>
	`${DOMAIN_HOST}${INTEGRATED_VIEWER_PATH}/${resultName}`;

// Analysis Viewer画面URL
export const ANALYSIS_VIEWER_PATH = "/analysis-viewer";
export const getAnalysisViewerURL = (resultName: string): string =>
	`${DOMAIN_HOST}${ANALYSIS_VIEWER_PATH}/${resultName}`;

// AI Training Management画面URL
export const AI_TRAINING_VIEWER_PATH = "/ai-training";

// ADCアノテーション画面URL
export const ADC_ANNOTATION_VIEWER_PATH = "/adc-annotation";
export const getADCAnnotationURL = (datasetName: string): string =>
	`${DOMAIN_HOST}${ADC_ANNOTATION_VIEWER_PATH}/${datasetName}`;

// ログイン画面URL
export const LOGIN_PATH = "/login";
export const LOGIN_URL = `${DOMAIN_HOST}${LOGIN_PATH}`;

// 入力フォームバリデーションエラーメッセージ
export const VALID_ERROR_MESSAGE = "Is in the wrong format";

// 再実行成功時のトースト表示時間(re-execute)
export const REEXECUTE_SUCCESS_TOAST_DURATION_MSEC = 5000;

// 再実行成功時のトースト表示時間(testrun)
export const RETESTRUN_SUCCESS_TOAST_DURATION_MSEC = 5000;

// 学習実行成功時のトースト表示時間[ms]
export const TRAINING_SUCCESS_TOAST_DURATION_MSEC = 5000;

// Arrowファイル読込成功時のトースト表示時間[ms]
export const LOADING_ARROW_FILE_SUCCESS_TOAST_DURATION_MSEC = 5000;

// DataGridの仮想化設定(ユニットテスト実行時は仮想化無効)
export const DISABLE_VIRTULIZATION = import.meta.env.MODE === "test";

// WaferMap 描画情報定義
export const IS_CHIP_EXIST = "1";
