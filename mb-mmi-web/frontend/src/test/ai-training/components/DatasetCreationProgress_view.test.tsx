import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ProgressBarModule from "~/components/elements/ProgressBar";
import { DatasetCreationProgress } from "~/features/ai-training/components/DatasetCreationProgress";

// ProgressBar の value 受け渡しを検証するため spy
const progressBarSpy = vi.spyOn(ProgressBarModule, "ProgressBar");

const baseProps = {
	visible: true,
	isCreating: false,
	isCancelling: false,
	datasetType: "TestType",
	datasetName: "TestName",
	progress: 0,
	cancel: vi.fn(),
};

const renderComp = (overrides: Partial<typeof baseProps> = {}) => {
	return render(<DatasetCreationProgress {...baseProps} {...overrides} />);
};

describe("DatasetCreationProgress", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("visible=false で null を返す", () => {
		const { container } = renderComp({ visible: false });
		expect(container.firstChild).toBeNull();
	});

	test("isCreating=true でメッセージと CANCEL ボタンと ProgressBar が表示される", () => {
		progressBarSpy.mockImplementation(({ value }) => (
			<div>MockProgress:{value}</div>
		));
		renderComp({ isCreating: true, progress: 25 });
		screen.getByText('Creating TestType dataset "TestName"');
		screen.getByRole("button", { name: "CANCEL" });
		screen.getByText("MockProgress:25");
	});

	test("isCancelling=true で Cancelling... 表示、CANCEL ボタン非表示", () => {
		progressBarSpy.mockImplementation(({ value }) => (
			<div>MockProgress:{value}</div>
		));
		renderComp({ isCancelling: true, progress: 80 });
		screen.getByText("Cancelling...");
		expect(screen.queryByRole("button", { name: "CANCEL" })).toBeNull();
		screen.getByText("MockProgress:80");
	});

	test("CANCEL ボタンクリックで cancel ハンドラ呼び出し", () => {
		const cancel = vi.fn();
		renderComp({ isCreating: true, cancel });
		fireEvent.click(screen.getByRole("button", { name: "CANCEL" }));
		expect(cancel).toHaveBeenCalled();
	});
});
