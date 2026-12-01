import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SizedContainer } from "~/components/elements/SizedContainer";

// --- ResizeObserver モック -------------------------------------------------
interface MockEntry {
	contentRect: { width: number };
}

class MockResizeObserver {
	private readonly callback: (entries: MockEntry[]) => void;
	private disconnected = false;
	constructor(cb: (entries: MockEntry[]) => void) {
		this.callback = cb;
		MockResizeObserver.instances.push(this);
	}
	observe(_target: Element): void {
		this.disconnected = false;
	}
	disconnect(): void {
		this.disconnected = true;
	}
	trigger(width: number): void {
		if (!this.disconnected) {
			this.callback([{ contentRect: { width } }]);
		}
	}
	isDisconnected(): boolean {
		return this.disconnected;
	}
	static instances: MockResizeObserver[] = [];
	static reset(): void {
		MockResizeObserver.instances = [];
	}
}

// グローバルへモックを差し替え
// biome-ignore lint/suspicious/noExplicitAny: テスト環境グローバル差し替えのため
(globalThis as any).ResizeObserver = MockResizeObserver;

// offsetWidth の値をテスト毎に調整できるようにする
const defineOffsetWidth = (value: number) => {
	Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
		configurable: true,
		get: () => value,
	});
};

describe("SizedContainer", () => {
	beforeEach(() => {
		MockResizeObserver.reset();
	});
	afterEach(() => {
		cleanup();
	});

	it("初期 width > 0 の場合、直ちに children を表示", () => {
		defineOffsetWidth(120);
		render(
			<SizedContainer>
				<div>child-content</div>
			</SizedContainer>,
		);
		// useLayoutEffect 内で offsetWidth 判定後 setReady(true) されるため即表示される
		expect(screen.getByText("child-content")).toBeTruthy();
		// ResizeObserver は生成されない
		expect(MockResizeObserver.instances.length).toBe(0);
	});

	it("初期 width = 0 の場合、ResizeObserver 発火後に children を表示", async () => {
		defineOffsetWidth(0);
		render(
			<SizedContainer>
				<div>delayed-child</div>
			</SizedContainer>,
		);
		// 直後は描画されない
		expect(screen.queryByText("delayed-child")).toBeNull();
		// ResizeObserver が生成される
		expect(MockResizeObserver.instances.length).toBe(1);
		const observer = MockResizeObserver.instances[0];

		// width=0 のまま trigger しても表示されない
		observer.trigger(0);
		expect(screen.queryByText("delayed-child")).toBeNull();

		// width>0 で trigger すると表示される
		observer.trigger(50);
		await waitFor(() => {
			expect(screen.getByText("delayed-child")).toBeTruthy();
		});

		// disconnect が呼ばれる
		expect(observer.isDisconnected()).toBe(true);
	});

	it("minHeight と className が適用される", () => {
		defineOffsetWidth(100);
		const { container } = render(
			<SizedContainer minHeight={200} className="custom-class">
				<div>height-check</div>
			</SizedContainer>,
		);
		const root = container.firstElementChild as HTMLElement | null;
		expect(root).not.toBeNull();
		if (root) {
			// MUI sx は CSS クラス経由で適用されるため getComputedStyle で検証
			const computedStyle = window.getComputedStyle(root);
			expect(computedStyle.minHeight).toBe("200px");
			expect(root.className).toContain("custom-class");
		}
	});

	it("デフォルト minHeight (100) が適用される", () => {
		defineOffsetWidth(100);
		const { container } = render(
			<SizedContainer>
				<div>default-height</div>
			</SizedContainer>,
		);
		const root = container.firstElementChild as HTMLElement | null;
		expect(root).not.toBeNull();
		if (root) {
			const computedStyle = window.getComputedStyle(root);
			expect(computedStyle.minHeight).toBe("100px");
		}
	});
});
