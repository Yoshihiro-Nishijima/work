import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements";
import * as Dataset from "~/features/ai-training/layouts/Dataset";
import * as ModelManager from "~/features/ai-training/layouts/ModelManager";
import { AiTraining } from "~/features/misc/layouts/AiTraining";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

// 子コンポーネントをスパイして単純化
const modelManagerSpy = vi.spyOn(ModelManager, "ModelManager");
modelManagerSpy.mockReturnValue(<div>ModelManager</div>);
const datasetSpy = vi.spyOn(Dataset, "Dataset");
datasetSpy.mockReturnValue(<div>Dataset</div>);
const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockReturnValue(<div>TitleBar:AI Training Management</div>);
const userMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
userMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("AiTraining Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("初期描画: document.title と子要素", () => {
		render(<AiTraining />);
		expect(document.title).toBe("AI Training Management");
		expect(screen.queryByText("ModelManager")).not.toBeNull();
		expect(screen.queryByText("Dataset")).not.toBeNull();
		expect(screen.queryByText("UserMenuBar")).not.toBeNull();
		expect(modelManagerSpy).toBeCalled();
		expect(datasetSpy).toBeCalled();
		expect(titleBarSpy).toBeCalled();
		expect(userMenuBarSpy).toBeCalled();
	});
});
