import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import SecondaryButton from "~/components/elements/SecondaryButton";

describe("SecondaryButton", () => {
	beforeEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("子要素をレンダリングしクリックでハンドラが呼ばれる", () => {
		const onClick = vi.fn();
		render(<SecondaryButton onClick={onClick}>CANCEL</SecondaryButton>);
		const btn = screen.getByRole("button", {
			name: /CANCEL/i,
		}) as HTMLButtonElement;
		expect(btn).toBeTruthy();
		fireEvent.click(btn);
		expect(onClick).toHaveBeenCalledTimes(1);
	});

	test("追加の props を透過する", () => {
		render(<SecondaryButton title="secondary-btn">OK</SecondaryButton>);
		const el = screen.getByRole("button", { name: /OK/i }) as HTMLButtonElement;
		expect(el.getAttribute("title")).toBe("secondary-btn");
	});

	test("ref が内部の button に渡される", () => {
		const ref = createRef<HTMLButtonElement>();
		render(<SecondaryButton ref={ref}>FOCUS_ME</SecondaryButton>);
		expect(ref.current).toBeInstanceOf(HTMLButtonElement);
		ref.current?.focus();
		expect(document.activeElement).toBe(ref.current);
	});
});
