import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "TrainingTypeSelect.test";
vi.mock("~/components/elements", async (importOriginal) => {
	const actual = await importOriginal<typeof import("~/components/elements")>();

	const selectHandle = defineComponentCapture("Select", {
		testId: "select-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "SELECT";
		},
		namespace: "TrainingTypeSelect.test",
	});
	registerToGlobalRegistry(selectHandle);
	return { ...actual, Select: selectHandle.comp };
});

import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import { TrainingTypeSelect } from "~/features/training-mode/components/TrainingTypeSelect";
import * as useTrainingQueue from "~/features/training-mode/hooks/useTrainingQueue";
import * as useTrainingTypeParam from "~/features/training-mode/hooks/useTrainingTypeParam";
import type { TrainingType } from "~/features/training-mode/type";

const useTrainingTypeParamsSpy = vi.spyOn(
	useTrainingTypeParam,
	"useTrainingTypeParam",
);
const setTrainingType = vi.fn();

const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");
const resultJobType = {
	jobType: undefined,
	enableDefect: true,
	enableDesign: true,
	enableBoxSegment: true,
	enableIntermediate: true,
	hasReferences: true,
};

const useTrainingQueueSpy = vi.spyOn(useTrainingQueue, "useTrainingQueue");
const setIsTrainingJobQueuedFn = vi.fn();
useTrainingQueueSpy.mockReturnValue({
	isRequesting: false,
	isSegmentation: undefined,
	doStartTraining: vi.fn(),
	doStartSegmentationTraining: vi.fn(),
	informationMessage: undefined,
	errorMessage: undefined,
	isTrainingJobQueued: false,
	setIsTrainingJobQueued: setIsTrainingJobQueuedFn,
	doDeleteTrainingModel: vi.fn(),
	doDeleteADCModel: vi.fn(),
	isDeleted: false,
	resetDeleted: vi.fn(),
});

describe("TrainingTypeSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		resetGlobalCaptureRegistry(namespace);
		useTrainingTypeParamsSpy.mockReset();
		useResultJobTypeSpy.mockReset();
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("jobType が undefined のとき、選択肢に Trainable D2D と Trainable D2DB の2つが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: undefined,
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(2);
			expect(selectProps.selectOptions).toEqual(["D2D", "D2DB"]);
			expect(selectProps.selectOptionsText?.length).toBe(2);
			expect(selectProps.selectOptionsText).toEqual([
				"Trainable D2D",
				"Trainable D2DB",
			]);
		});
	});

	test("jobType が Trainable D2DB のとき、選択肢に Trainable D2D と Trainable D2DB の2つが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Trainable D2DB",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(2);
			expect(selectProps.selectOptions).toEqual(["D2D", "D2DB"]);
			expect(selectProps.selectOptionsText?.length).toBe(2);
			expect(selectProps.selectOptionsText).toEqual([
				"Trainable D2D",
				"Trainable D2DB",
			]);
		});
	});

	test("jobType が Camera のとき、選択肢に Trainable D2D のみが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Camera",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(1);
			expect(selectProps.selectOptions).toEqual(["D2D"]);
			expect(selectProps.selectOptionsText?.length).toBe(1);
			expect(selectProps.selectOptionsText).toEqual(["Trainable D2D"]);
		});
	});

	test("jobType が D2D のとき、選択肢に Trainable D2D と Trainable D2DB の2つが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "D2D",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(2);
			expect(selectProps.selectOptions).toEqual(["D2D", "D2DB"]);
			expect(selectProps.selectOptionsText?.length).toBe(2);
			expect(selectProps.selectOptionsText).toEqual([
				"Trainable D2D",
				"Trainable D2DB",
			]);
		});
	});

	test("jobType が Matching のとき、選択肢に Trainable D2D と Trainable D2DB の2つが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Matching",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(2);
			expect(selectProps.selectOptions).toEqual(["D2D", "D2DB"]);
			expect(selectProps.selectOptionsText?.length).toBe(2);
			expect(selectProps.selectOptionsText).toEqual([
				"Trainable D2D",
				"Trainable D2DB",
			]);
		});
	});

	test("jobType が C2C のとき、選択肢に Trainable D2D と Trainable D2DB の2つが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "C2C",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(2);
			expect(selectProps.selectOptions).toEqual(["D2D", "D2DB"]);
			expect(selectProps.selectOptionsText?.length).toBe(2);
			expect(selectProps.selectOptionsText).toEqual([
				"Trainable D2D",
				"Trainable D2DB",
			]);
		});
	});

	test("jobType が Trainable D2D のとき、選択肢に Trainable D2D のみが表示されること", async () => {
		// Arrange
		const user = userEvent.setup();
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Trainable D2D",
		});
		render(<TrainingTypeSelect />);

		// Fieldsetのlegend の検証
		expect(screen.queryByText("Training Type")).not.toBeNull();

		// Act
		await user.click(screen.getByTestId("select-mock"));

		// Assert
		await waitFor(() => {
			const select = getFromGlobalRegistry("Select", namespace);
			const captured = select?.getCaptured() ?? [];
			const selectProps = captured[captured.length - 1] as {
				item?: string;
				selectOptions?: string[];
				selectOptionsText?: string[];
			};
			expect(selectProps.item).toBe("D2D");
			expect(selectProps.selectOptions?.length).toBe(1);
			expect(selectProps.selectOptions).toEqual(["D2D"]);
			expect(selectProps.selectOptionsText?.length).toBe(1);
			expect(selectProps.selectOptionsText).toEqual(["Trainable D2D"]);
		});
	});

	test("D2DのみのjobType かつ trainingType が D2DB のとき、引数 D2D で setTrainingType が呼ばれること", () => {
		// Arrange
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2DB" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Camera",
		});

		// Act
		render(<TrainingTypeSelect />);

		// Assert
		expect(setTrainingType).toBeCalledWith("D2D");
	});

	test("項目を選択したとき、setTrainingType と setIsTrainingJobQueued が呼ばれること", () => {
		// Arrange
		useTrainingTypeParamsSpy.mockReturnValue({
			trainingType: "D2D" as TrainingType,
			setTrainingType,
		});
		useResultJobTypeSpy.mockReturnValue({
			...resultJobType,
			jobType: "Trainable D2DB",
		});
		render(<TrainingTypeSelect />);

		// Act
		const select = getFromGlobalRegistry("Select", namespace);
		const captured = select?.getCaptured() ?? [];
		const selectProps = captured[captured.length - 1] as {
			setItem?: (v: string) => void;
		};
		selectProps.setItem?.("D2DB");

		// Assert
		expect(setTrainingType).toBeCalledWith("D2DB");
		expect(setIsTrainingJobQueuedFn).toBeCalledWith(false);
	});
});
