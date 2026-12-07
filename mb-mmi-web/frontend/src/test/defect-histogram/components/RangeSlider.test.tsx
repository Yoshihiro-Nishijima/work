import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RangeSlider } from "~/features/defect-histogram/components/RangeSlider";

afterEach(cleanup);

describe("RangeSlider", () => {
	it("emits a finite lower endpoint without crossing the upper endpoint", () => {
		const onChange = vi.fn();
		render(
			<RangeSlider
				dataRange={{ lower: 0, upper: 10 }}
				selectedRange={{ lower: 2, upper: 8 }}
				valueUnit="nm"
				disabled={false}
				onChange={onChange}
			/>,
		);

		fireEvent.change(screen.getByRole("spinbutton", { name: "Lower" }), {
			target: { value: "3.5" },
		});
		fireEvent.blur(screen.getByRole("spinbutton", { name: "Lower" }));
		expect(onChange).toHaveBeenCalledWith({ lower: 3.5, upper: 8 });
		expect(screen.getAllByText("nm")).toHaveLength(2);
		expect(
			(screen.getByRole("spinbutton", { name: "Lower" }) as HTMLInputElement)
				.value,
		).toBe("3.5");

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
				valueUnit={null}
				disabled={false}
				onChange={vi.fn()}
			/>,
		);

		expect(screen.getByText("Range unavailable")).toBeTruthy();
	});

	it("keeps a synthetic slider maximum out of the selected range and inputs", () => {
		const onChange = vi.fn();
		render(
			<RangeSlider
				dataRange={{ lower: 5, upper: 5 }}
				selectedRange={{ lower: 5, upper: 5 }}
				valueUnit="px²"
				disabled={false}
				onChange={onChange}
			/>,
		);

		const slider = screen.getByRole("slider", {
			name: "Maximum histogram value",
		});
		expect(slider.getAttribute("aria-valuemax")).toBe("6");
		expect(
			(screen.getByRole("spinbutton", { name: "Lower" }) as HTMLInputElement)
				.value,
		).toBe("5");
		expect(
			(screen.getByRole("spinbutton", { name: "Upper" }) as HTMLInputElement)
				.value,
		).toBe("5");
		expect(slider.getAttribute("aria-valuenow")).toBe("5");
		expect(screen.getAllByText("px²")).toHaveLength(2);
		expect(onChange).not.toHaveBeenCalled();
	});
});
