import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { HeatMapToggle } from "~/features/integrated-viewer-map/components/HeatMapToggle";

describe("HeatMapToggle", () => {
	afterEach(() => {
		cleanup();
	});

	test("ラベルを1行で表示し、クリックで切り替える", async () => {
		const user = userEvent.setup();
		const onToggle = vi.fn();
		const { container, rerender } = render(
			<HeatMapToggle isSelected={false} onToggle={onToggle} />,
		);

		const toggle = screen.getByTitle("Show HeatMap");
		expect(container.firstElementChild).toBe(toggle);
		expect(getComputedStyle(toggle).width).toBe("160px");
		expect(getComputedStyle(toggle).height).toBe("31px");
		expect(getComputedStyle(toggle).whiteSpace).toBe("nowrap");
		expect(getComputedStyle(toggle).justifyContent).toBe("center");
		expect(getComputedStyle(toggle).backgroundColor).not.toBe(
			"rgba(0, 0, 0, 0)",
		);

		const stack = toggle.firstElementChild as HTMLElement;
		const checkIcon = stack.firstElementChild as SVGElement;
		expect(getComputedStyle(stack).justifyContent).toBe("center");
		expect(getComputedStyle(checkIcon).position).toBe("absolute");
		expect(getComputedStyle(checkIcon).visibility).toBe("hidden");
		expect(getComputedStyle(checkIcon).left).toBe("-6px");
		const checkLeft = getComputedStyle(checkIcon).left;

		await user.hover(toggle);
		expect(getComputedStyle(toggle).backgroundColor).toBe("rgb(245, 245, 245)");
		rerender(<HeatMapToggle isSelected onToggle={onToggle} />);
		expect(getComputedStyle(toggle).backgroundColor).toBe("rgb(227, 242, 253)");
		expect(getComputedStyle(checkIcon).visibility).toBe("visible");
		expect(getComputedStyle(checkIcon).left).toBe(checkLeft);
		await user.click(toggle);
		expect(onToggle).toHaveBeenCalledOnce();
	});
});
