import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { SlideTransition } from "~/components/elements/SlideTransition";

describe("SlideTransition Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("SlideTransition 設定確認", () => {
		// アニメーション用のコンポーネントのため、スナップショットでの確認ができない
		// 代わりに、各種設定を確認する
		const mockChild = (): JSX.Element => {
			return <></>;
		};
		const slideComponent = SlideTransition({ children: mockChild() });
		// コンポーネント名
		expect(slideComponent.type.render.name).toStrictEqual("Slide");
		// アニメーション方向
		expect(slideComponent.props.direction).toStrictEqual("up");
	});
});
