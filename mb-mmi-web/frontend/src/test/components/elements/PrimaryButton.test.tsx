import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import PrimaryButton from "~/components/elements/PrimaryButton";

describe("PrimaryButton", () => {
	beforeEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("子要素をレンダリングしクリックでハンドラが呼ばれる", () => {
		const onClick = vi.fn();
		render(<PrimaryButton onClick={onClick}>SAVE</PrimaryButton>);
		const btn = screen.getByRole("button", {
			name: /SAVE/i,
		}) as HTMLButtonElement;
		expect(btn).toBeTruthy();
		fireEvent.click(btn);
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	test("追加の props を透過する", () => {
		render(<PrimaryButton title="primary-btn">OK</PrimaryButton>);
		const el = screen.getByRole("button", { name: /OK/i }) as HTMLButtonElement;
		expect(el.getAttribute("title")).toBe("primary-btn");
	});

	test("ref が内部の button に渡される", () => {
		const ref = createRef<HTMLButtonElement>();
		render(<PrimaryButton ref={ref}>FOCUS_ME</PrimaryButton>);
		// ref が設定されていること
		expect(ref.current).toBeInstanceOf(HTMLButtonElement);
		// focus() が呼べることを確認
		ref.current?.focus();
		expect(document.activeElement).toBe(ref.current);
	});
});
