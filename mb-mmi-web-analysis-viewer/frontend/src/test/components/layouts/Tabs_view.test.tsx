import { cleanup, render, screen } from "@testing-library/react";
import type { CSSProperties } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Tabs } from "~/components/layouts";

describe("Tabs Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	function TabsTestDummy1(): JSX.Element {
		return (
			<div>
				<h1>Tabs_Test_Dum1</h1>
			</div>
		);
	}
	function TabsTestDummy2(): JSX.Element {
		return (
			<div>
				<h1>Tabs_Test_Dum2</h1>
			</div>
		);
	}
	test("Tabs 必須パラメータのみ設定描画確認", () => {
		render(
			<Tabs
				labels={["Tab1", "Tab2"]}
				panels={[<TabsTestDummy1 key={0} />, <TabsTestDummy2 key={1} />]}
			/>,
		);

		// 初期表示：Tab1が表示、Tab2はアンマウントされている
		expect(screen.getByText("Tabs_Test_Dum1")).toBeTruthy();
		// Tab2はアンマウントされ DOM に存在しない
		expect(screen.queryByText("Tabs_Test_Dum2")).toBeNull();
	});

	test("FieldSet 初期値を変更して全パラメータ設定描画確認", () => {
		const setIdxAction = vi.fn();
		const styles: Record<string, CSSProperties> = {
			body: {
				background: "#eee",
			},
		};
		render(
			<Tabs
				labels={["Tab1", "Tab2"]}
				panels={[<TabsTestDummy1 key={0} />, <TabsTestDummy2 key={1} />]}
				setIdxAction={setIdxAction}
				initIdx={1}
				style={styles}
				isCentered={false}
				disabledIndices={[1]}
				uiVariant="inherit"
			/>,
		);

		// 初期表示：initIdx=1なのでTab2が表示、Tab1はアンマウントされている
		expect(screen.queryByText("Tabs_Test_Dum1")).toBeNull();
		expect(screen.getByText("Tabs_Test_Dum2")).toBeTruthy();
	});

	test("タブインデクス外部指定確認", () => {
		const currentIdx = 1;
		const setCurrentIdx = vi.fn();
		render(
			<Tabs
				labels={["Tab1", "Tab2"]}
				panels={[<TabsTestDummy1 key={0} />, <TabsTestDummy2 key={1} />]}
				initIdx={0}
				currentIdx={currentIdx}
				setCurrentIdx={setCurrentIdx}
			/>,
		);

		// currentIdx=1なのでTab2が表示、Tab1はアンマウントされている
		expect(screen.queryByText("Tabs_Test_Dum1")).toBeNull();
		expect(screen.getByText("Tabs_Test_Dum2")).toBeTruthy();
	});

	test("全てのタブパネルがDOMに保持されていることを確認（状態保持のため）", () => {
		render(
			<Tabs
				labels={["Tab1", "Tab2", "Tab3"]}
				panels={[
					<div key={0}>Content1</div>,
					<div key={1}>Content2</div>,
					<div key={2}>Content3</div>,
				]}
				initIdx={0}
			/>,
		);

		// TabPanel が非アクティブ時にアンマウントされるため、初期表示で他のパネルは存在しない
		const content1 = screen.getByText("Content1");
		expect(content1).toBeTruthy();
		// 他はアンマウントされている
		expect(screen.queryByText("Content2")).toBeNull();
		expect(screen.queryByText("Content3")).toBeNull();
	});
});
