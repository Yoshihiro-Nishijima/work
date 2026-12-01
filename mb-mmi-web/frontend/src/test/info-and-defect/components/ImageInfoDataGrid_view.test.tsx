import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as StyledTable from "~/components/elements";
import type { StyledTableInfo } from "~/components/elements";
import { ImageInfoDataGrid } from "~/features/info-and-defect/components/ImageInfoDataGrid";
import * as useImageInfo from "~/features/info-and-defect/hooks/useImageInfo";
import type { ImageInfo } from "~/features/info-and-defect/types";

const styledTableSpy = vi.spyOn(StyledTable, "StyledTable");

const useImageInfospy = vi.spyOn(useImageInfo, "useImageInfo");

const rowHeight = 20;
const tableHeight = 4 * (rowHeight + 12) + 2;

describe("ImageInfoDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("ImageInfoDataGrid 取得データの表示確認", async () => {
		const imageInfoList: ImageInfo[] = [
			{ item: "Width", value: 12.44 },
			{ item: "Height", value: 10.8 },
		];
		const expectDataList: StyledTableInfo[] = [
			{ item: "Width", value: "12.44 um" },
			{ item: "Height", value: "10.8 um" },
		];
		useImageInfospy.mockReturnValue({ total: 1, imageInfoList });

		const { container } = render(<ImageInfoDataGrid />);

		expect(useImageInfospy).toBeCalledTimes(1);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		// 表示内容の確認
		expect(screen.queryByText("12.44 um")).not.toBeNull();
		expect(screen.queryByText("10.8 um")).not.toBeNull();

		// StyledTableに正しいpropsが渡されていることを確認
		const styledTable = styledTableSpy.mock.calls[0][0];
		expect(styledTable.dataList).toStrictEqual(expectDataList);
	});
});
