import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useImageInfo from "~/features/info-and-defect/hooks/useImageInfo";

import { SFovInfoDataGrid } from "~/features/s-fov-info/components/SFovInfoDataGrid";
import * as useSFovInfo from "~/features/s-fov-info/hooks/useSFovInfo";

const rowHeight = 18;
const tableHeight = 12 * (rowHeight + 12) + 2;

describe("SFovInfoDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("SFovInfoDataGrid Fov、ImageInfoなし", async () => {
		const useSFovInfospy = vi.spyOn(useSFovInfo, "useSFovInfo");
		useSFovInfospy.mockReturnValue(undefined);
		const useImageInfoSpy = vi.spyOn(useImageInfo, "useImageInfo");
		useImageInfoSpy.mockReturnValue({
			total: 0,
			imageInfoList: [],
		});

		const { container } = render(<SFovInfoDataGrid />);

		expect(useSFovInfospy).toBeCalledTimes(1);
		await waitFor(() => {
			// Box コンポーネントの height 検証
			const box = container.querySelector(".MuiBox-root");
			expect(box).not.toBeNull();
			const boxStyle = window.getComputedStyle(box as Element);
			expect(boxStyle.height).toBe(`${tableHeight}px`);
			expect(boxStyle.overflow).toBe("auto");

			expect(screen.queryByText("Chip (x, y)")).toBeNull();
			expect(screen.queryByText("mFOV No.")).toBeNull();
			expect(screen.queryByText("sFOV No.")).toBeNull();
			expect(screen.queryByText("Seq No.")).toBeNull();
			expect(screen.queryByText("Area No.")).toBeNull();
			expect(screen.queryByText("FOV X [um]")).toBeNull();
			expect(screen.queryByText("FOV Y [um]")).toBeNull();
			expect(screen.queryByText("Pixel Size [nm/pixel]")).toBeNull();
			expect(screen.queryByText("Frame")).toBeNull();
			expect(screen.queryByText("CoordX [nm]")).toBeNull();
			expect(screen.queryByText("CoordY [nm]")).toBeNull();
		});
	});

	test("SFovInfoDataGrid Fovあり、ImageInfoなし", async () => {
		const useSFovInfospy = vi.spyOn(useSFovInfo, "useSFovInfo");
		useSFovInfospy.mockReturnValue({
			imageNo: 1,
			mfovNo: 1,
			sfovNo: 1,
			areaNo: 1,
			chipX: 0,
			chipY: 0,
			sfovX: 10000,
			sfovY: 10000,
			seqNo: 3,
			pixelSize: 100,
			scanMode: "TVx16",
			frame: 1,
		});
		const useImageInfoSpy = vi.spyOn(useImageInfo, "useImageInfo");
		useImageInfoSpy.mockReturnValue({
			total: 0,
			imageInfoList: [],
		});

		const { container } = render(<SFovInfoDataGrid />);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		expect(useSFovInfospy).toBeCalledTimes(1);
		expect(screen.queryByText("Chip (x, y)")).not.toBeNull();
		expect(screen.queryByText("mFOV No.")).not.toBeNull();
		expect(screen.queryByText("sFOV No.")).not.toBeNull();
		expect(screen.queryByText("Seq No.")).not.toBeNull();
		expect(screen.queryByText("Area No.")).not.toBeNull();
		expect(screen.queryByText("FOV X [um]")).not.toBeNull();
		expect(screen.queryByText("FOV Y [um]")).not.toBeNull();
		expect(screen.queryByText("Pixel Size [nm/pixel]")).not.toBeNull();
		expect(screen.queryByText("Frame")).not.toBeNull();
	});

	test("SFovInfoDataGrid Fov、ImageInfoあり", async () => {
		const useSFovInfospy = vi.spyOn(useSFovInfo, "useSFovInfo");
		useSFovInfospy.mockReturnValue({
			imageNo: 1,
			mfovNo: 1,
			sfovNo: 1,
			areaNo: 1,
			chipX: 0,
			chipY: 0,
			sfovX: 10000,
			sfovY: 10000,
			seqNo: 3,
			pixelSize: 100,
			scanMode: "TVx16",
			frame: 1,
		});
		const useImageInfoSpy = vi.spyOn(useImageInfo, "useImageInfo");
		useImageInfoSpy.mockReturnValue({
			total: 0,
			imageInfoList: [
				{
					item: "Width",
					value: 12.44,
				},
				{
					item: "Height",
					value: 10.8,
				},
			],
		});

		render(
			<Provider>
				<SFovInfoDataGrid />
			</Provider>,
		);

		expect(useSFovInfospy).toBeCalledTimes(1);
		expect(screen.queryByText("Chip (x, y)")).not.toBeNull();
		expect(screen.queryByText("mFOV No.")).not.toBeNull();
		expect(screen.queryByText("sFOV No.")).not.toBeNull();
		expect(screen.queryByText("Seq No.")).not.toBeNull();
		expect(screen.queryByText("Area No.")).not.toBeNull();
		expect(screen.queryByText("FOV X [um]")).not.toBeNull();
		expect(screen.queryByText("FOV Y [um]")).not.toBeNull();
		expect(screen.queryByText("Pixel Size [nm/pixel]")).not.toBeNull();
		expect(screen.queryByText("Frame")).not.toBeNull();
		expect(screen.queryByText("CoordX [nm]")).not.toBeNull();
		expect(screen.queryByText("CoordY [nm]")).not.toBeNull();
	});
});
