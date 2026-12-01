import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SaveButton } from "~/features/upload-config/components/SaveButton";

// 外部依存ボタンコンポーネントをモック
vi.mock("~/components/elements/PrimaryButton", () => ({
	default: (props: {
		children: React.ReactNode;
		onClick?: () => void;
		loading?: boolean;
	}) => (
		<button
			data-testid="primary-button"
			type="button"
			onClick={props.onClick}
			disabled={props.loading}
		>
			{props.children}
		</button>
	),
}));

const onClick = vi.fn();
describe("SaveButton 描画確認", () => {
	afterEach(() => {
		cleanup();
	});

	test("SaveButton 初期表示(フル指定)", () => {
		render(<SaveButton loading={false} onClick={onClick} />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");
	});

	test("SaveButton 初期表示(任意パラメータ省略)", () => {
		render(<SaveButton />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");
	});

	test("SaveButton loading中", () => {
		render(<SaveButton loading={true} />);
		const primary = screen.getByTestId("primary-button") as HTMLButtonElement;
		expect(primary.textContent).toBe("Save");
		expect(primary.disabled).toBe(true);
	});

	test("SaveButton buttonクリック", () => {
		render(<SaveButton onClick={onClick} />);

		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");

		fireEvent.click(primary);
		expect(onClick).toBeCalled();
	});
});
