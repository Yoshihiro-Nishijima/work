import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	ADC_ANNOTATION_VIEWER_PATH,
	AI_TRAINING_VIEWER_PATH,
	INTEGRATED_VIEWER_PATH,
	LOGIN_PATH,
	PROGRESS_MONITOR_PATH,
	RESULT_VIEWER_PATH,
	SEGMENTATION_PATH,
	TEST_RUN_PATH,
	VIEW_SFOV_PATH,
} from "~/config";
import * as ADCAnnotationModule from "~/features/misc/layouts/ADCAnnotation";
import * as AiTrainingModule from "~/features/misc/layouts/AiTraining";
import * as LoginViewModule from "~/features/misc/layouts/LoginView";
import * as ManagementModule from "~/features/misc/layouts/Management";
import * as ProgressMonitorModule from "~/features/misc/layouts/ProgressMonitor";
import * as ResultViewerModule from "~/features/misc/layouts/ResultViewer";
import * as SFovViewModule from "~/features/misc/layouts/SFovView";
import * as SegmentationModule from "~/features/misc/layouts/Segmentation";
import * as TestRunModule from "~/features/misc/layouts/TestRun";
import * as useLoginedUser from "~/features/users/hooks/useLoginedUser";
import { AppRoutes } from "~/routes";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const loginViewSpy = vi.spyOn(LoginViewModule, "default");
loginViewSpy.mockReturnValue(<div>LoginView</div>);

const managementSpy = vi.spyOn(ManagementModule, "default");
managementSpy.mockReturnValue(<div>Management</div>);

const resultViewerSpy = vi.spyOn(ResultViewerModule, "default");
resultViewerSpy.mockReturnValue(<div>ResultViewer</div>);

const testRunSpy = vi.spyOn(TestRunModule, "default");
testRunSpy.mockReturnValue(<div>TestRun</div>);

const progressMonitorSpy = vi.spyOn(ProgressMonitorModule, "default");
progressMonitorSpy.mockReturnValue(<div>ProgressMonitor</div>);

const segmentationSpy = vi.spyOn(SegmentationModule, "default");
segmentationSpy.mockReturnValue(<div>Segmentation</div>);

const sFovViewSpy = vi.spyOn(SFovViewModule, "default");
sFovViewSpy.mockReturnValue(<div>SFovView</div>);

// pixi.jsのテスト準備ができていないためvi.mockでモック化
vi.mock("~/features/misc/layouts/IntegratedViewer", () => {
	return {
		default: () => (
			<div data-testid="integrated-viewer-mock">IntegratedViewer</div>
		),
	};
});

const aiTrainingSpy = vi.spyOn(AiTrainingModule, "default");
aiTrainingSpy.mockReturnValue(<div>AiTraining</div>);

const adcAnnotationSpy = vi.spyOn(ADCAnnotationModule, "default");
adcAnnotationSpy.mockReturnValue(<div>ADCAnnotation</div>);

const useLoginedUserSpy = vi.spyOn(useLoginedUser, "useLoginedUser");
const setLoginedUser = vi.fn();

describe("ルート画面 Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ログイン画面(/login)にアクセスした場合、LoginViewが表示されること", async () => {
		// Arrange: 未認証状態でログイン画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: LOGIN_PATH,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: LoginViewが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(loginViewSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でルート画面(/)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でルート画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: "/",
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: 未認証のため全コンポーネントが呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でルート画面(/)にアクセスした場合、Managementが表示されること", async () => {
		// Arrange: 認証済み状態でルート画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: "/",
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: Managementが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(managementSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でResultViewer画面(/results/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でResultViewer画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${RESULT_VIEWER_PATH}/test123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: 未認証のため全コンポーネントが呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でResultViewer画面(/results/xxx)にアクセスした場合、ResultViewerが表示されること", async () => {
		// Arrange: 認証済み状態でResultViewer画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${RESULT_VIEWER_PATH}/test123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		// Assert: ResultViewerが1回レンダリングされることを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(resultViewerSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でTestRun画面(/test-run/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でTestRun画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${TEST_RUN_PATH}/run456`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: 未認証のため全コンポーネントが呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でTestRun画面(/test-run/xxx)にアクセスした場合、TestRunが表示されること", async () => {
		// Arrange: 認証済み状態でTestRun画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${TEST_RUN_PATH}/run456`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: TestRunが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(testRunSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でProgressMonitor画面(/progress-monitor/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でProgressMonitor画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${PROGRESS_MONITOR_PATH}/monitor789`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: どのコンポーネントも呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);

			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でProgressMonitor画面(/progress-monitor/xxx)にアクセスした場合、ProgressMonitorが表示されること", async () => {
		// Arrange: 認証済み状態でProgressMonitor画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${PROGRESS_MONITOR_PATH}/monitor789`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: ProgressMonitorが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(progressMonitorSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でSegmentation画面(/segmentation/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でSegmentation画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${SEGMENTATION_PATH}/seg123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: どのコンポーネントも呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(segmentationSpy).toHaveBeenCalledTimes(0);

			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でSegmentation画面(/segmentation/xxx)にアクセスした場合、Segmentationが表示されること", async () => {
		// Arrange: 認証済み状態でSegmentation画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${SEGMENTATION_PATH}/seg123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: Segmentationが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(segmentationSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でSFovView画面(/SFovView/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でSFovView画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${VIEW_SFOV_PATH}/fov456`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: どのコンポーネントも呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);

			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でSFovView画面(/SFovView/xxx)にアクセスした場合、SFovViewが表示されること", async () => {
		// Arrange: 認証済み状態でSFovView画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${VIEW_SFOV_PATH}/fov456`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: SFovViewが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(sFovViewSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でIntegratedViewer画面(/integrated-viewer/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でIntegratedViewer画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${INTEGRATED_VIEWER_PATH}/int789`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		await waitFor(() => {
			// Assert: IntegratedViewerモックが表示されないことを検証（lazy importのためwaitFor使用）
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();

			// Assert: どのコンポーネントも呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でIntegratedViewer画面(/integrated-viewer/xxx)にアクセスした場合、IntegratedViewerが表示されること", async () => {
		// Arrange: 認証済み状態でIntegratedViewer画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${INTEGRATED_VIEWER_PATH}/int789`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: IntegratedViewerモックが表示されることを検証（lazy importのためwaitFor使用）
			expect(queryByTestId("integrated-viewer-mock")).toBeTruthy();
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でAiTraining画面(/ai-training)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でAiTraining画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: AI_TRAINING_VIEWER_PATH,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: どのコンポーネントも呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);

			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でAiTraining画面(/ai-training)にアクセスした場合、AiTrainingが表示されること", async () => {
		// Arrange: 認証済み状態でAiTraining画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: AI_TRAINING_VIEWER_PATH,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: AiTrainingが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(aiTrainingSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未認証状態でADCAnnotation画面(/adc-annotation/xxx)にアクセスした場合、ユーザ情報取得が呼ばれ、コンポーネントは表示されないこと", async () => {
		// Arrange: 未認証状態でADCAnnotation画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${ADC_ANNOTATION_VIEWER_PATH}/adc123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得が呼ばれる
		expect(setLoginedUser).toHaveBeenCalled();

		// Assert: どのコンポーネントも呼ばれていないことを検証（lazy importのためwaitFor使用）
		await waitFor(() => {
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(0);

			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("認証済み状態でADCAnnotation画面(/adc-annotation/xxx)にアクセスした場合、ADCAnnotationが表示されること", async () => {
		// Arrange: 認証済み状態でADCAnnotation画面にアクセス
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${ADC_ANNOTATION_VIEWER_PATH}/adc123`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		const { queryByTestId } = render(<AppRoutes />);

		// Assert: ユーザ情報取得は呼ばれない（既に認証済みのため）
		expect(setLoginedUser).not.toHaveBeenCalled();

		await waitFor(() => {
			// Assert: ADCAnnotationが1回レンダリングされることを検証（lazy importのためwaitFor使用）
			expect(adcAnnotationSpy).toHaveBeenCalledTimes(1);
			// Assert: 他のコンポーネントが呼ばれていないことを検証
			expect(loginViewSpy).toHaveBeenCalledTimes(0);
			expect(managementSpy).toHaveBeenCalledTimes(0);
			expect(resultViewerSpy).toHaveBeenCalledTimes(0);
			expect(testRunSpy).toHaveBeenCalledTimes(0);
			expect(progressMonitorSpy).toHaveBeenCalledTimes(0);
			expect(segmentationSpy).toHaveBeenCalledTimes(0);
			expect(sFovViewSpy).toHaveBeenCalledTimes(0);
			expect(queryByTestId("integrated-viewer-mock")).toBeFalsy();
			expect(aiTrainingSpy).toHaveBeenCalledTimes(0);
		});
	});

	test("未定義のパスにアクセスした場合、ルート(/)にリダイレクトされること", () => {
		// Arrange: 未定義パスにアクセス
		const replaceSpy = vi.fn();
		useLoginedUserSpy.mockReturnValue({
			loginedUser: { loginId: "test", roles: ["all"] },
			setLoginedUser,
		});
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: "/unknown-path",
				search: "",
				hostname: "",
				replace: replaceSpy,
			},
			writable: true,
		});

		// Act: コンポーネントを描画
		render(<AppRoutes />);

		// Assert: ルートにリダイレクトされる
		expect(replaceSpy).toHaveBeenCalledWith("/");
		// Assert: ユーザ情報取得は呼ばれない
		expect(setLoginedUser).not.toHaveBeenCalled();
	});
});
