import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";
import { ReExecuteButton } from "~/features/recipe/components/re-execute";
import * as useJobType from "~/features/recipe/hooks";
import * as useExecuteRecipeCommonParam from "~/features/recipe/hooks";
import * as useReExecute from "~/features/recipe/hooks/useReExecute";
import type { DesignType, JobType, RecipeBase } from "~/features/recipe/types";

const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");
const useExecuteRecipeCommonParamSpy = vi.spyOn(
	useExecuteRecipeCommonParam,
	"useExecuteRecipeCommonParam",
);
const useReExecuteSpy = vi.spyOn(useReExecute, "useReExecute");

const defaultUploadParam = {
	enabled: false,
	server: "",
	defectImages: false,
	umMarker: false,
};

const defaultRecipeCommonParams = {
	jobName: "jobA",
	jobType: "Matching" as JobType,
	commonBase: {} as RecipeBase,
	designEnabled: false,
	numDefects: 1,
	designType: "Custom" as DesignType,
	outputDesignBasedDefectCoords: false,
	uploadParam0: defaultUploadParam,
	uploadParam1: defaultUploadParam,
};

const defaultReExecute = {
	isExecuting: false,
	isSuccess: false,
	errorMessage: undefined as ErrorMessage | undefined,
	doReExecute: vi.fn().mockReturnValue(vi.fn()),
};

describe("ReExecuteButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Re-executeボタンが正しく表示されること", () => {
		// Arrange: モック設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが表示されることを検証
		expect(screen.getByText("Re-execute")).toBeDefined();
	});

	test("useReExecuteが呼ばれることを検証", () => {
		// Arrange: モック設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: useReExecuteが呼ばれることを検証
		expect(useReExecuteSpy).toHaveBeenCalled();
	});

	test("jobTypeがMatchingの場合はボタンが有効化されること", () => {
		// Arrange: jobType を Matching に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが有効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(false);
	});

	test("jobTypeがTrainable D2DBの場合はボタンが有効化されること", () => {
		// Arrange: jobType を Trainable D2DB に設定
		useJobTypeSpy.mockReturnValue("Trainable D2DB");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが有効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(false);
	});

	test("jobTypeがTrainable D2Dの場合はボタンが有効化されること", () => {
		// Arrange: jobType を Trainable D2D に設定
		useJobTypeSpy.mockReturnValue("Trainable D2D");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが有効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(false);
	});

	test("jobTypeがD2Dの場合はボタンが有効化されること", () => {
		// Arrange: jobType を D2D に設定
		useJobTypeSpy.mockReturnValue("D2D");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが有効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(false);
	});

	test("jobTypeがC2Cの場合はボタンが有効化されること", () => {
		// Arrange: jobType を C2C に設定
		useJobTypeSpy.mockReturnValue("C2C");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが有効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(false);
	});

	test("jobTypeがCameraの場合はボタンが無効化されること", () => {
		// Arrange: jobType を Camera に設定
		useJobTypeSpy.mockReturnValue("Camera");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue(defaultReExecute);

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ボタンが無効化されていることを検証
		const button = screen.getByText("Re-execute");
		expect(button.hasAttribute("disabled")).toBe(true);
	});

	test("Re-executeボタンをクリックするとdoReExecuteが呼ばれること", async () => {
		// Arrange: doReExecute モックを準備
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Assert: doReExecuteが呼ばれることを検証
		expect(doReExecute).toHaveBeenCalledTimes(1);
	});

	test("isExecuting=trueの場合はローディング状態が表示されること", () => {
		// Arrange: isExecuting を true に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			isExecuting: true,
		});

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: ローディング状態を検証
		const button = screen.getByText("Re-execute");
		expect(
			button.closest("button")?.querySelector(".MuiCircularProgress-root"),
		).toBeDefined();
	});

	test("isSuccess=trueの場合は成功メッセージのトーストが表示されること", () => {
		// Arrange: isSuccess を true に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			isSuccess: true,
		});

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: 成功メッセージが表示されることを検証
		expect(
			screen.getByText("Succeeded in sending re-execution request."),
		).toBeDefined();
	});

	test("errorMessageが存在する場合はエラーアイコンが表示されること", async () => {
		// Arrange: 初期状態で描画し、クリック後に errorMessage を設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		const { rerender } = render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Arrange: エラー状態に変更して再レンダリング
		const errorMessage: ErrorMessage = [
			{ loc: ["test1"], msg: "test error message", type: "test3" },
		];
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage,
			doReExecute,
		});
		rerender(<ReExecuteButton />);

		// Assert: エラーアイコンが表示されることを検証
		expect(screen.getByTestId("error-button")).toBeDefined();
	});

	test("errorMessageが存在しない場合はエラーアイコンが表示されないこと", () => {
		// Arrange: errorMessage を undefined に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage: undefined,
		});

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: エラーアイコンが表示されないことを検証
		expect(screen.queryByTestId("error-button")).toBeNull();
	});

	test("errorMessageが空配列の場合はエラーアイコンが表示されないこと", () => {
		// Arrange: errorMessage を空配列に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage: [],
		});

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: エラーアイコンが表示されないことを検証
		expect(screen.queryByTestId("error-button")).toBeNull();
	});

	test("複数のエラーメッセージが存在する場合もエラーアイコンが表示されること", async () => {
		// Arrange: 初期状態で描画し、クリック後に複数のエラーメッセージを設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		const { rerender } = render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Arrange: エラー状態に変更して再レンダリング
		const errorMessage: ErrorMessage = [
			{ loc: ["test1"], msg: "error1", type: "type1" },
			{ loc: ["test2"], msg: "error2", type: "type2" },
			{ loc: ["test3"], msg: "error3", type: "type3" },
		];
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage,
			doReExecute,
		});
		rerender(<ReExecuteButton />);

		// Assert: エラーアイコンが表示されることを検証
		expect(screen.getByTestId("error-button")).toBeDefined();
	});

	test("エラーアイコンをクリックするとエラーダイアログが表示されること", async () => {
		// Arrange: 初期状態で描画し、クリック後に errorMessage を設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		const { rerender } = render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Arrange: エラー状態に変更して再レンダリング
		const errorMessage: ErrorMessage = [
			{ loc: ["test1"], msg: "test error message", type: "test3" },
		];
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage,
			doReExecute,
		});
		rerender(<ReExecuteButton />);

		// Act: エラーアイコンをクリック
		const errorButton = screen.getByTestId("error-button");
		await user.click(errorButton);

		// Assert: エラーダイアログが表示されることを検証
		expect(screen.getByText("Re-Execute Error")).toBeDefined();
	});

	test("成功トーストの閉じるボタンをクリックするとトーストが閉じること", async () => {
		// Arrange: isSuccess を true に設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			isSuccess: true,
		});
		render(<ReExecuteButton />);

		// Assert: トーストが表示されていることを確認
		expect(
			screen.getByText("Succeeded in sending re-execution request."),
		).toBeDefined();

		// Act: 閉じるボタンをクリック
		const closeButton = screen.getByTitle("Close");
		await user.click(closeButton);

		// Assert: トーストがDOMから削除されることを検証
		await waitFor(() => {
			expect(
				screen.queryByText("Succeeded in sending re-execution request."),
			).toBeNull();
		});
	});

	test("jobNameが異なる場合はエラーアイコンが表示されないこと", () => {
		// Arrange: errorMessage を設定し、異なる jobName を設定
		useJobTypeSpy.mockReturnValue("Matching");
		const errorMessage: ErrorMessage = [
			{ loc: ["test1"], msg: "test error message", type: "test3" },
		];
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage,
		});
		useExecuteRecipeCommonParamSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			jobName: "jobB",
		});

		// Act: コンポーネントを描画
		render(<ReExecuteButton />);

		// Assert: エラーアイコンが表示されないことを検証
		expect(screen.queryByTestId("error-button")).toBeNull();
	});

	test("Re-executeボタンをクリック後に正常終了した場合は成功トーストが表示されること", async () => {
		// Arrange: 初期状態で描画し、クリック後に isSuccess を true に変更
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		const { rerender } = render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Arrange: 成功状態に変更して再レンダリング
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			isSuccess: true,
			doReExecute,
		});
		rerender(<ReExecuteButton />);

		// Assert: 成功メッセージが表示されることを検証
		expect(
			screen.getByText("Succeeded in sending re-execution request."),
		).toBeDefined();
	});

	test("Re-executeボタンをクリック後にエラーが発生した場合はエラーダイアログが表示されること", async () => {
		// Arrange: 初期状態で描画し、クリック後に errorMessage を設定
		useJobTypeSpy.mockReturnValue("Matching");
		useExecuteRecipeCommonParamSpy.mockReturnValue(defaultRecipeCommonParams);
		const user = userEvent.setup();
		const doReExecute = vi.fn().mockReturnValue(vi.fn());
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			doReExecute,
		});
		const { rerender } = render(<ReExecuteButton />);

		// Act: Re-executeボタンをクリック
		const button = screen.getByText("Re-execute");
		await user.click(button);

		// Arrange: エラー状態に変更して再レンダリング
		const errorMessage: ErrorMessage = [
			{ loc: ["test1"], msg: "test error", type: "error_type" },
		];
		useReExecuteSpy.mockReturnValue({
			...defaultReExecute,
			errorMessage,
			doReExecute,
		});
		rerender(<ReExecuteButton />);

		// Assert: エラーダイアログが表示されることを検証
		expect(screen.getByText("Re-Execute Error")).toBeDefined();
	});
});
