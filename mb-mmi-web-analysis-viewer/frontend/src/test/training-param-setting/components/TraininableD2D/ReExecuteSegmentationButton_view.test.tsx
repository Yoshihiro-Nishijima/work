import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useModelNameParam from "~/features/training-mode/hooks/useModelNameParam";
import * as useTrainingQueue from "~/features/training-mode/hooks/useTrainingQueue";
import { ReExecuteSegmentationButton } from "~/features/training-param-setting/components/TraininableD2D/ReExecuteSegmentationButton";
import * as useTrainingParameterD2D from "~/features/training-param-setting/hooks/useTrainingParametersD2D";
import type { TrainingCountType } from "~/features/training-param-setting/hooks/useTrainingParametersD2D";

// ReExecuteSegmentationButton.tsxのPrivate定数
const TOAST_TOP_MARGIN = 20;

// Toastコンポーネントをモック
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

const doStartSegmentationTraining = vi.fn();
const useTrainingQueueSpy = vi.spyOn(useTrainingQueue, "useTrainingQueue");
const useTrainingQueueDefault = {
	isRequesting: false,
	isSegmentation: true,
	doStartTraining: vi.fn(),
	doStartSegmentationTraining,
	informationMessage: undefined as string[] | undefined,
	errorMessage: undefined as
		| { loc: (string | number)[]; msg: string; type: string }[]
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

const useTrainingParameterD2DSpy = vi.spyOn(
	useTrainingParameterD2D,
	"useTrainingParameterD2D",
);
const useTrainingParameterD2DDefault = {
	trainingCountType: "Epoch" as TrainingCountType,
	segmentsTrainingCountType: "Epoch" as TrainingCountType,
	trainingCount: 1,
	segmentsTrainingCount: 0,
	clipLimitValue: 0,
	blockSizeValue: 0,
	sigmaColorValue: 0,
	sigmaSpaceValue: 0,
	ratioValue: 0,
	numberOfSegmentsValue: 0,
	dummyRatioValue: 0,
	isBrightness: true,
	isBlur: true,
	isZoom: false,
	isSegmentation: true,
	setTrainingCountType: vi.fn(),
	setSegmentsTrainingCountType: vi.fn(),
	setTrainingCount: vi.fn(),
	setSegmentsTrainingCount: vi.fn(),
	setClipLimitValue: vi.fn(),
	setBlockSizeValue: vi.fn(),
	setSigmaColorValue: vi.fn(),
	setSigmaSpaceValue: vi.fn(),
	setRatioValue: vi.fn(),
	setNumberOfSegmentsValue: vi.fn(),
	setDummyRatioValue: vi.fn(),
	setIsBrightness: vi.fn(),
	setIsBlur: vi.fn(),
	setIsZoom: vi.fn(),
	setIsSegmentation: vi.fn(),
	setDefaultValueTrainingParameterD2D: vi.fn(),
	setMinValueTrainingParameterD2D: vi.fn(),
};

const getBoundingClientRectSpy = vi.spyOn(
	HTMLElement.prototype,
	"getBoundingClientRect",
);
const getBoundingClientRectDefault = {
	height: 0,
	width: 0,
	x: 0,
	y: 0,
	right: 0,
	left: 50,
	top: 0,
	bottom: 80,
	toJSON: vi.fn(),
};

describe("ReExecuteSegmentationButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useTrainingQueueSpy.mockReset();
		useModelNameParamSpy.mockReset();
		useTrainingParameterD2DSpy.mockReset();
		getBoundingClientRectSpy.mockReset();
	});

	test("isBaseModelUsing:true Re-Execute Segmentationボタンが表示され有効である", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=true の状態でレンダリング
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: ボタンが表示され、disabled=false である
		const btn = screen.queryByText(
			"Re-Execute Segmentation",
		) as HTMLButtonElement;
		expect(btn).not.toBeNull();
		expect(btn.disabled).toBe(false);
	});

	test("isBaseModelUsing:false Re-Train Segmentationボタンが表示され有効である", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=false の状態でレンダリング
		render(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: ボタンが表示され、disabled=false である
		const btn = screen.queryByText(
			"Re-Train Segmentation",
		) as HTMLButtonElement;
		expect(btn).not.toBeNull();
		expect(btn.disabled).toBe(false);
	});

	test("isBaseModelUsing:undefined Re-Train Segmentationボタンが表示され有効である", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=undefined の状態でレンダリング
		render(<ReExecuteSegmentationButton />);

		// Assert: ボタンが表示され、disabled=false である
		const btn = screen.queryByText(
			"Re-Train Segmentation",
		) as HTMLButtonElement;
		expect(btn).not.toBeNull();
		expect(btn.disabled).toBe(false);
	});

	test("isBaseModelUsing:true ボタンクリックで doStartSegmentationTraining が true で呼ばれる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=true でレンダリング
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Act: ボタンをクリック
		const user = userEvent.setup();
		await user.click(screen.getByText("Re-Execute Segmentation"));

		// Assert: doStartSegmentationTraining が true で呼ばれる
		await waitFor(() => {
			expect(doStartSegmentationTraining).toBeCalledWith(true);
		});
	});

	test("isBaseModelUsing:false ボタンクリックで doStartSegmentationTraining が false で呼ばれる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=false でレンダリング
		render(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Act: ボタンをクリック
		const user = userEvent.setup();
		await user.click(screen.getByText("Re-Train Segmentation"));

		// Assert: doStartSegmentationTraining が false で呼ばれる
		await waitFor(() => {
			expect(doStartSegmentationTraining).toBeCalledWith(false);
		});
	});

	test("isBaseModelUsing:undefined ボタンクリックで doStartSegmentationTraining が undefined で呼ばれる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: isBaseModelUsing=undefined でレンダリング
		render(<ReExecuteSegmentationButton />);

		// Act: ボタンをクリック
		const user = userEvent.setup();
		await user.click(screen.getByText("Re-Train Segmentation"));

		// Assert: doStartSegmentationTraining が undefined で呼ばれる
		await waitFor(() => {
			expect(doStartSegmentationTraining).toBeCalledWith(undefined);
		});
	});

	test("useTrainingQueueのisSegmentation:true, errorMessage:undefined でinformationMessageが存在する場合 success トーストが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: ["information1", "information2"],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: コンポーネントをレンダリング
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: mockToast に渡された props を検証
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("information1\r\ninformation2");
		expect(last.severity).toBe("success");
		expect(last.anchorOrigin).toEqual({
			vertical: "top",
			horizontal: "right",
		});
		expect(last.displayPosition).toEqual({
			top: `${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
			right: "20px",
		});
		expect(last.trigger).toBeDefined();
		expect(last.trigger.isOpen).toBe(true);
	});

	test("useTrainingQueueのisSegmentation:trueでerrorMessageが存在する場合 error トーストが表示される", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [
				{ loc: [], msg: "error1", type: "" },
				{ loc: [], msg: "error2", type: "" },
			],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: mockToast に渡された props を検証
		const lastErr = mockToast.mock.lastCall?.[0];
		expect(lastErr).toBeDefined();
		expect(lastErr.message).toBe("error1\r\nerror2");
		expect(lastErr.severity).toBe("error");
		expect(lastErr.anchorOrigin).toEqual({
			vertical: "top",
			horizontal: "right",
		});
		expect(lastErr.displayPosition).toEqual({
			top: `${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
			right: "20px",
		});
		expect(lastErr.trigger).toBeDefined();
		expect(lastErr.trigger.isOpen).toBe(true);
	});

	test("useTrainingQueueのisSegmentation:false の場合 トーストが表示されない", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isSegmentation: false,
			informationMessage: ["Success queued training Job."],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: トーストが表示されない
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.trigger.isOpen).toBe(false);
	});

	test("useTrainingQueueのisSegmentation:true, informationMessage:undefined, errorMessage:undefined の場合 トーストが表示されない", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: トーストが表示されない
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.trigger.isOpen).toBe(false);
	});

	test("isBaseModelUsing=true かつ informationMessage と errorMessage が undefined のとき message は Re-Execute Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=false かつ informationMessage と errorMessage が undefined のとき message は Re-Train Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Re-Train Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Train Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=true かつ informationMessage:空文字 errorMessage:undefined のとき message は Re-Execute Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: [""],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=false かつ informationMessage:空文字 errorMessage:undefined のとき message は Re-Train Success になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: [""],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Re-Train Success"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Train Success");
		expect(last.severity).toBe("success");
	});

	test("isBaseModelUsing=true かつ errorMessage:空文字 のとき message は Re-Execute Error になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [{ loc: [], msg: "", type: "" }],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: message はデフォルトの "Re-Execute Error"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Execute Error");
		expect(last.severity).toBe("error");
	});

	test("isBaseModelUsing=false かつ errorMessage:空文字 のとき message は Re-Train Error になる", () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			errorMessage: [{ loc: [], msg: "", type: "" }],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: message はデフォルトの "Re-Train Error"
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.message).toBe("Re-Train Error");
		expect(last.severity).toBe("error");
	});

	test("トースト閉じるボタンクリック時 トーストが閉じる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			informationMessage: ["information1", "information2"],
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		render(<ReExecuteSegmentationButton isBaseModelUsing />);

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

	test("isValidModelName:false のときボタンが無効である", () => {
		// Arrange: modelName が無効な状態にする
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
			modelName: "",
			isValidModelName: false,
		});
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: ボタンが disabled である
		const btn = screen.getByText(
			"Re-Execute Segmentation",
		) as HTMLButtonElement;
		expect(btn.disabled).toBe(true);
	});

	test("useTrainingParameterD2DのisSegmentation:false のときボタンが無効である", () => {
		// Arrange: isSegmentation=false を返すように設定
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
			isSegmentation: false,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: ボタンが disabled である
		const btn = screen.getByText(
			"Re-Execute Segmentation",
		) as HTMLButtonElement;
		expect(btn.disabled).toBe(true);
	});

	test("isRequesting:true のときボタンが無効である", () => {
		// Arrange: isRequesting=true を返すように設定
		useTrainingQueueSpy.mockReturnValue({
			...useTrainingQueueDefault,
			isRequesting: true,
			isSegmentation: true,
		});
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act
		render(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: ボタンが disabled である
		const btn = screen.getByText(
			"Re-Execute Segmentation",
		) as HTMLButtonElement;
		expect(btn.disabled).toBe(true);
	});

	test("isBaseModelUsing:true のとき displayPosition に right と top が設定される", async () => {
		// Arrange: getBoundingClientRect をモックしてボタン位置を制御
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(
			<ReExecuteSegmentationButton isBaseModelUsing />,
		);
		await waitFor(() => screen.getByText("Re-Execute Segmentation"));
		rerender(<ReExecuteSegmentationButton isBaseModelUsing />);

		// Assert: displayPosition は right を持ち、top が bottom+20 である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(
			`${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
		);
		expect(last.displayPosition.right).toBe("20px");
		expect(last.anchorOrigin.horizontal).toBe("right");
	});

	test("isBaseModelUsing:false のとき displayPosition に left と top が設定される", async () => {
		// Arrange: getBoundingClientRect をモックしてボタン位置を制御
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({
			...useModelNameParamDefault,
		});
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
		});

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(
			<ReExecuteSegmentationButton isBaseModelUsing={false} />,
		);
		await waitFor(() => screen.getByText("Re-Train Segmentation"));
		rerender(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: displayPosition は left を持ち、top が bottom+20 である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(
			`${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
		);
		expect(last.displayPosition.left).toBe(
			`${getBoundingClientRectDefault.left}px`,
		);
		expect(last.anchorOrigin.horizontal).toBe("left");
	});

	test("isBaseModelUsing:false で refBound.bottom が undefined のとき top は TOAST_TOP_MARGIN になる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
			bottom: undefined,
		} as unknown as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(
			<ReExecuteSegmentationButton isBaseModelUsing={false} />,
		);
		await waitFor(() => screen.getByText("Re-Train Segmentation"));
		rerender(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: top が TOAST_TOP_MARGIN である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(`${TOAST_TOP_MARGIN}px`);
		expect(last.displayPosition.left).toBe(
			`${getBoundingClientRectDefault.left}px`,
		);
	});

	test("isBaseModelUsing:false で refBound.left が undefined のとき left は 0px になる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
			bottom: 80,
			left: undefined,
		} as unknown as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(
			<ReExecuteSegmentationButton isBaseModelUsing={false} />,
		);
		await waitFor(() => screen.getByText("Re-Train Segmentation"));
		rerender(<ReExecuteSegmentationButton isBaseModelUsing={false} />);

		// Assert: left が 0px である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(
			`${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
		);
		expect(last.displayPosition.left).toBe("0px");
	});

	test("isBaseModelUsing:undefined で refBound.bottom が undefined のとき top は TOAST_TOP_MARGIN になる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
			bottom: undefined,
		} as unknown as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(<ReExecuteSegmentationButton />);
		await waitFor(() => screen.getByText("Re-Train Segmentation"));
		rerender(<ReExecuteSegmentationButton />);

		// Assert: top が TOAST_TOP_MARGIN である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(`${TOAST_TOP_MARGIN}px`);
		expect(last.displayPosition.left).toBe(
			`${getBoundingClientRectDefault.left}px`,
		);
	});

	test("isBaseModelUsing:undefined で refBound.left が undefined のとき left は 0px になる", async () => {
		// Arrange
		useTrainingQueueSpy.mockReturnValue({ ...useTrainingQueueDefault });
		useModelNameParamSpy.mockReturnValue({ ...useModelNameParamDefault });
		useTrainingParameterD2DSpy.mockReturnValue({
			...useTrainingParameterD2DDefault,
		});
		getBoundingClientRectSpy.mockReturnValue({
			...getBoundingClientRectDefault,
			bottom: 80,
			left: undefined,
		} as unknown as DOMRect);

		// Act: 初回レンダリング -> ボタンが DOM に入るのを待つ -> 再レンダリング
		const { rerender } = render(<ReExecuteSegmentationButton />);
		await waitFor(() => screen.getByText("Re-Train Segmentation"));
		rerender(<ReExecuteSegmentationButton />);

		// Assert: left が 0px である
		const last = mockToast.mock.lastCall?.[0];
		expect(last).toBeDefined();
		expect(last.displayPosition.top).toBe(
			`${getBoundingClientRectDefault.bottom + TOAST_TOP_MARGIN}px`,
		);
		expect(last.displayPosition.left).toBe("0px");
	});
});
