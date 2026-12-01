import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as SFovInfoDataGrid from "~/features/s-fov-info/components/SFovInfoDataGrid";

import { SFovInfo } from "~/features/s-fov-info/layouts/SFovInfo";

const sFovInfoDataGridSpy = vi.spyOn(SFovInfoDataGrid, "SFovInfoDataGrid");
sFovInfoDataGridSpy.mockReturnValue(<div>SFovInfoDataGrid</div>);

describe("SFovInfo Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("SFovInfo 描画確認", () => {
		// Arrange・Act: コンポーネントをレンダリング
		render(<SFovInfo />);

		// Assert: ルート要素の存在とスタイル確認
		const rootElement = screen.getByTestId("sfovinfo-root");
		expect(rootElement).toBeTruthy();

		const styles = getComputedStyle(rootElement);
		expect(styles.height).toBe("100%");
		// MUIコンポーネントにsxで設定した値のままではなくCSS用に変換されているので注意
		expect(styles.backgroundColor).toBe("rgb(255, 255, 255)");
		expect(styles.borderTop).toBe("1px solid");
		expect(styles.borderBottom).toBe("1px solid");

		// Assert: SFovInfoDataGridが描画されること
		const dataGrid = screen.getByText("SFovInfoDataGrid");
		expect(dataGrid).toBeTruthy();

		// Assert: SFovInfoDataGridコンポーネントが呼び出されたこと
		expect(sFovInfoDataGridSpy).toHaveBeenCalledTimes(1);
	});
});
