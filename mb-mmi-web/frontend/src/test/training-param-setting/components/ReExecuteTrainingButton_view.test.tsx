import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { mmiTheme } from "~/routes";

import * as useTrainingProgressInfo from "~/features/progress-monitor/hooks/useTrainingProgressInfo";
import * as useModelNameParam from "~/features/training-mode/hooks/useModelNameParam";
import * as useTrainingQueue from "~/features/training-mode/hooks/useTrainingQueue";
// Toastコンポーネントをモックして trigger をキャプチャ
const mockToast = vi.fn();
vi.mock("~/components/elements/Toast", () => ({
	Toast: (props: {
		message: string;
		trigger: { isOpen: boolean; onClose: () => void };
		severity?: string;
		anchorOrigin?: { vertical: string; horizontal: string };
		displayPosition?: { top?: string; left?: string; right?: string };
	}) => {
		const { trigger, ...rest } = props;
		mockToast({
			...rest,
			trigger: { isOpen: trigger.isOpen, onClose: trigger.onClose },
		});
		return <div />;
	},
}));

import { ReExecuteTrainingButton } from "~/features/training-param-setting/components/ReExecuteTrainingButton";

const doStartTraining = vi.fn();
const useTrainingQueueSpy = vi.spyOn(useTrainingQueue, "useTrainingQueue");
const useTrainingQueueDefault = {
	isRequesting: false,
	isSegmentation: false,
	doStartTraining,
	doStartSegmentationTraining: vi.fn(),
	informationMessage: undefined as string[] | undefined,
	errorMessage: undefined as
		| { loc: string[]; msg: string; type: string }[]
		| undefined,
	isTrainingJobQueued: false,
	setIsTrainingJobQueued: vi.fn(),
	doDeleteTrainingModel: vi.fn(),
	doDeleteADCModel: vi.fn(),
	isDeleted: undefined as boolean | undefined,
	resetDeleted: vi.fn(),
};

const useModelNameParamSpy = vi.spyOn(useModelNameParam, "useModelNameParam");
const useModelNameParamDefault = {
	modelName: "model",
	setModelName: vi.fn(),
	baseModelName: "model2",
	setBaseModelName: vi.fn(),
	isValidModelName: true,
	setIsValidModelName: vi.fn(),
};

const useTrainingProgressInfoSpy = vi.spyOn(
	useTrainingProgressInfo,
	"useTrainingProgressInfo",
);
const useTrainingProgressInfoDefault = {
	trainingProgressInfos: [],
	setSort: vi.fn(),
	isQueuing: vi.fn(),
};

describe("ReExecuteTrainingButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingQueueSpy.mockReset();
		useModelNameParamSpy.mockReset();
		useTrainingProgressInfoSpy.mockReset();
	});

	test("isBaseModelUsing が true の場合 Re-Execute Training ボタンが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.queryByRole("button", {
			name: "Re-Execute Training",
		});
		expect(button).not.toBeNull();
		expect(button).toHaveProperty("disabled", false);
	});

	test("isBaseModelUsing が false の場合 Start Training ボタンが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Assert
		const button = screen.queryByRole("button", { name: "Start Training" });
		expect(button).not.toBeNull();
		expect(button).toHaveProperty("disabled", false);
	});

	test("isBaseModelUsing が undefined の場合 Start Training ボタンが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton />);

		// Assert
		const button = screen.queryByRole("button", { name: "Start Training" });
		expect(button).not.toBeNull();
		expect(button).toHaveProperty("disabled", false);
	});

	test("Re-Execute Training ボタンクリック時 doStartTraining が true で呼ばれる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		const user = userEvent.setup();
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Act
		await user.click(screen.getByText("Re-Execute Training"));

		// Assert
		await waitFor(() => {
			expect(doStartTraining).toBeCalledWith(true);
		});
	});

	test("Start Training ボタンクリック時、doStartTraining が false で呼ばれる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		const user = userEvent.setup();
		render(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Act
		await user.click(screen.getByText("Start Training"));

		// Assert
		await waitFor(() => {
			expect(doStartTraining).toBeCalledWith(false);
		});
	});

	test("isSegmentation:false, errorMessage:undefined でinformationMessage がある場合 success トーストが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: ["information1", "information2"],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("information1\r\ninformation2");
		expect(last.severity).toBe("success");
		expect(last.anchorOrigin).toEqual({
			vertical: "bottom",
			horizontal: "right",
		});
		expect(last.displayPosition).toEqual({
			bottom: "40px",
			right: mmiTheme.spacing(1),
		});
		expect(last.trigger).toBeDefined();
		expect(last.trigger.isOpen).toBe(true);
	});

	test("isSegmentation:falseでerrorMessage がある場合 error トーストが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [
				{ loc: [], msg: "error1", type: "" },
				{ loc: [], msg: "error2", type: "" },
			],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const lastErr = mockToast.mock.lastCall?.[0];
		expect(lastErr).toBeDefined();
		expect(lastErr.message).toBe("error1\r\nerror2");
		expect(lastErr.severity).toBe("error");
		expect(lastErr.anchorOrigin).toEqual({
			vertical: "bottom",
			horizontal: "right",
		});
		expect(lastErr.displayPosition).toEqual({
			bottom: "40px",
			right: mmiTheme.spacing(1),
		});
		expect(lastErr.trigger).toBeDefined();
		expect(lastErr.trigger.isOpen).toBe(true);
	});

	test("isSegmentation が true の場合 トーストが表示されない", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isSegmentation: true,
			errorMessage: [
				{ loc: [], msg: "error1", type: "" },
				{ loc: [], msg: "error2", type: "" },
			],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert: トーストが表示されない
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.trigger.isOpen).toBe(false);
	});

	test("useTrainingQueueのisSegmentation:true, informationMessage:undefined, errorMessage:undefined の場合 トーストが表示されない", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert: トーストが表示されない
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.trigger.isOpen).toBe(false);
	});

	test("isBaseModelUsing=true かつ informationMessage と errorMessage が undefined のとき message は Re-Execute Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=false かつ informationMessage と errorMessage が undefined のとき message は Start Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Start Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Start Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=true かつ informationMessage:空文字 errorMessage:undefined のとき message は Re-Execute Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: [""],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=false かつ informationMessage:空文字 errorMessage:undefined のとき message は Start Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: [""],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Start Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Start Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=true かつ errorMessage:空文字 のとき message は Re-Execute Error になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [{ loc: [], msg: "", type: "" }],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Error"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Error");
		expect(last.severity).toBe("error");
	});

	test("isBaseModelUsing=false かつ errorMessage:空文字 のとき message は Start Error になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [{ loc: [], msg: "", type: "" }],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Start Error"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Start Error");
		expect(last.severity).toBe("error");
	});

	test("トースト閉じるボタンクリック時 トーストが閉じる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: ["information1", "information2"],
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Act: モック Toast に渡された trigger を取得して onClose を呼ぶ
		const closeToast = mockToast.mock.lastCall?.[0];
		expect(closeToast).toBeDefined();
		closeToast.trigger.onClose();

		// Assert: トーストがisOpen=falseで呼ばれる
		await waitFor(() => {
			const last = mockToast.mock.lastCall?.[0];
			expect(last).toBeDefined();
			expect(last.trigger.isOpen).toBe(false);
		});
	});

	test("isRequesting が true の場合 ボタンが無効化される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isRequesting: true,
			isSegmentation: true,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.getByRole("button", { name: "Re-Execute Training" });
		expect(button).toHaveProperty("disabled", true);
	});

	test("isValidModelName が false の場合 ボタンが無効化される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isSegmentation: true,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
			isValidModelName: false,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.getByRole("button", { name: "Re-Execute Training" });
		expect(button).toHaveProperty("disabled", true);
	});

	test("isTrainingJobQueued が true の場合 ボタンが無効化される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isTrainingJobQueued: true,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.getByRole("button", { name: "Re-Execute Training" });
		expect(button).toHaveProperty("disabled", true);
	});

	test("modelName と baseModelName が同じ場合 ボタンが無効化される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isSegmentation: true,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
			modelName: "model2",
			baseModelName: "model2",
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.getByRole("button", { name: "Re-Execute Training" });
		expect(button).toHaveProperty("disabled", true);
	});

	test("isQueuing が true の場合 ボタンが無効化される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isSegmentation: true,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
			isQueuing: (_modelName: string) => true,
		});

		// Act
		render(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const button = screen.getByRole("button", { name: "Re-Execute Training" });
		expect(button).toHaveProperty("disabled", true);
	});

	test("isBaseModelUsing:true のとき displayPosition に right と bottom が設定される", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(<ReExecuteTrainingButton isBaseModelUsing />);
		await waitFor(() => screen.getByText("Re-Execute Training"));
		rerender(<ReExecuteTrainingButton isBaseModelUsing />);

		// Assert
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.bottom).toBe("40px");
		expect(last.displayPosition.right).toBe(mmiTheme.spacing(1));
	});

	test("isBaseModelUsing:false のとき displayPosition に left と top が設定される", async () => {
		// Arrange: getBoundingClientRect をモックしてボタン位置を制御
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		const getRectSpy = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockReturnValue({ top: 80, left: 50 } as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(
			<ReExecuteTrainingButton isBaseModelUsing={false} />,
		);
		await waitFor(() => screen.getByText("Start Training"));
		rerender(<ReExecuteTrainingButton isBaseModelUsing={false} />);

		// Assert: displayPosition は left を持ち、top が top-60 である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe("20px");
		expect(last.displayPosition.left).toBe("50px");

		getRectSpy.mockRestore();
	});

	test("isBaseModelUsing:undefined のとき displayPosition に left と top が設定される", async () => {
		// Arrange: getBoundingClientRect をモックしてボタン位置を制御
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			...useTrainingProgressInfoDefault,
		});

		const getRectSpy = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockReturnValue({ top: 80, left: 50 } as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(<ReExecuteTrainingButton />);
		await waitFor(() => screen.getByText("Start Training"));
		rerender(<ReExecuteTrainingButton />);

		// Assert: displayPosition は left を持ち、top が top-60 である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe("20px");
		expect(last.displayPosition.left).toBe("50px");

		getRectSpy.mockRestore();
	});
});
