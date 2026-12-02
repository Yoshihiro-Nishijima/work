import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RangeSlider } from "~/features/defect-histogram/components/RangeSlider";

describe("RangeSlider", () => {
	it("emits a finite lower endpoint without crossing the upper endpoint", () => {
		const onChange = vi.fn();
		render(
			<RangeSlider
				dataRange={{ lower: 0, upper: 10 }}
				selectedRange={{ lower: 2, upper: 8 }}
				disabled={false}
				onChange={onChange}
			/>,
		);

		fireEvent.change(screen.getByRole("spinbutton", { name: "Lower" }), {
			target: { value: "3.5" },
		});
		fireEvent.blur(screen.getByRole("spinbutton", { name: "Lower" }));
		expect(onChange).toHaveBeenCalledWith({ lower: 3.5, upper: 8 });

		fireEvent.change(screen.getByRole("spinbutton", { name: "Lower" }), {
			target: { value: "9" },
		});
		fireEvent.blur(screen.getByRole("spinbutton", { name: "Lower" }));
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("disables controls when no numeric data range exists", () => {
		render(
			<RangeSlider
				dataRange={null}
				selectedRange={null}
				disabled={false}
				onChange={vi.fn()}
			/>,
		);

		expect(screen.getByText("Range unavailable")).toBeTruthy();
	});
});
