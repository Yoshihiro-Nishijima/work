import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import SFovView from "~/features/misc/layouts/SFovView";

const toolDataName = "toolData";
const mFovNo = 2;
const sFovNo = 9;

describe("SFovView", () => {
	afterEach(() => {
		cleanup();
	});

	test("sFovImageURLのtoolDataNameが空文字でないかつmFovNoとsFovNoが正の整数の場合", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		// 画像のsrc属性が正しいかをテストする
		expect(image.getAttribute("src")).toBe(
			`http://localhost:3000/tool-data/${toolDataName}/${mFovNo}-${sFovNo}-sem.bmp`,
		);
	});

	test("sFovImageURLのtoolDataNameが空文字の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView//${mFovNo}/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのmFovNoが空文字の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}//${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのsFovNoが空文字の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのmFovNoが0の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/0/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのsFovNoが0の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/0`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのmFovNoが負の整数の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/-1/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのsFovNoが負の整数の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/-1`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのmFovNoが文字列の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/A/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのsFovNoが文字列の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/A`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのmFovNoが小数の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/1.5/${sFovNo}`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});

	test("sFovImageURLのsFovNoが小数の場合はsrcが空文字になる", () => {
		Object.defineProperty(window, "location", {
			value: {
				pathname: `/SFovView/${toolDataName}/${mFovNo}/1.5`,
			},
		});
		render(<SFovView />);
		const image: HTMLImageElement = screen.getByRole("img");
		expect(image.getAttribute("src")).toBe("");
	});
});
