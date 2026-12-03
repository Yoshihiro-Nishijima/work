import { cleanup, render } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
	vitest,
} from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// このテストファイル専用の名前空間
const namespace = "Spacing_view.test";
// MUI Box をモックし、渡された props を捕捉
// namespace をリテラル文字列で指定（テストファイル間の競合を防ぐ）
vi.mock("@mui/material/Box", () => {
	const handle = defineComponentCapture("Box", {
		testId: "box-mock",
		renderLabel: () => "BOX",
		// このテストファイル専用の名前空間を直接指定する
		namespace: "Spacing_view.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

import { Spacing } from "~/components/elements";

describe("Spacing Render確認", () => {
	afterEach(() => {
		cleanup();
		vitest.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("Spacing デフォルト描画確認", () => {
		// Act
		const { queryByTestId } = render(<Spacing />);

		// Assert
		// Box コンポーネントが描画されていることを確認
		expect(queryByTestId("box-mock")).toBeTruthy();

		// Box引数 sx がデフォルトの空オブジェクトであることを確認
		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured).toHaveLength(1);
		expect(captured[0]).toEqual({ sx: {} });
	});

	test("Spacing mx/my の反映確認", () => {
		// Act
		const { queryByTestId } = render(<Spacing mx={3} my={4} />);

		// Assert
		// Box コンポーネントが描画されていることを確認
		expect(queryByTestId("box-mock")).toBeTruthy();

		// Box引数 sx が引数の mx、my が指定されることを確認
		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured).toHaveLength(1);
		expect(captured[0]).toEqual({ sx: { mx: 3, my: 4 } });
	});
});
