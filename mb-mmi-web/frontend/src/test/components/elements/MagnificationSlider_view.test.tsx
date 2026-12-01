import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

// MUI icons をモックして data-testid を返す
vi.mock("@mui/icons-material/AddCircleOutline", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "AddCircleOutlineIcon",
		}),
}));
vi.mock("@mui/icons-material/RemoveCircleOutline", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "RemoveCircleOutlineIcon",
		}),
}));

import { MagnificationSlider } from "~/components/elements";

describe("MagnificationSlider Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	const setSliderAlpha = vi.fn();
	let nowValue = 20;
	let stepSlider = 10;

	const handleChangeMagnificatonSlider = (
		_event: Event,
		newValue: number | number[],
	): void => {
		setSliderAlpha(Array.isArray(newValue) ? newValue[0] : newValue);
	};
	const handleOnClickMagnificatonAdd = (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		const newValue = nowValue + stepSlider;
		setSliderAlpha(newValue);
	};
	const handleOnClickMagnificatonRemove = (
		_event: React.MouseEvent<HTMLElement, MouseEvent>,
	): void => {
		const newValue = nowValue - stepSlider;
		setSliderAlpha(newValue);
	};

	test("MagnificationSlider 必須パラメータのみ設定描画確認(パーセント表示)", async () => {
		const user = userEvent.setup();
		render(
			<MagnificationSlider
				maxValue={3000}
				minValue={10}
				increment={10}
				magnification={0.2}
				handleChangeSliderEvent={handleChangeMagnificatonSlider}
				handleOnClickAddEvent={handleOnClickMagnificatonAdd}
				handleOnClickRemoveEvent={handleOnClickMagnificatonRemove}
			/>,
		);

		const buttonAry = screen.getAllByRole("button");
		const sliderAry = screen.getAllByRole("slider");
		stepSlider = Number(sliderAry[0]?.getAttribute("step"));

		expect(screen.queryByText("1x")).toBeNull();

		// +ボタン (userEventで操作)
		await user.click(buttonAry[0]);
		expect(setSliderAlpha).toBeCalledWith(30);
		expect(screen.queryByTestId("AddCircleOutlineIcon")).not.toBeNull();
		expect(setSliderAlpha).toBeCalledWith(30);
		expect(screen.queryByTestId("AddCircleOutlineIcon")).not.toBeNull();

		// -ボタンクリック
		await user.click(buttonAry[1]);
		expect(setSliderAlpha).toBeCalledWith(10);
		expect(screen.queryByTestId("RemoveCircleOutlineIcon")).not.toBeNull();
		expect(sliderAry[0]?.getAttribute("aria-label")).toBe(
			"MagnificationSlider",
		);
		expect(sliderAry[0]?.getAttribute("max")).toBe(String(3000));
		expect(sliderAry[0]?.getAttribute("min")).toBe(String(10));
		expect(sliderAry[0]?.getAttribute("step")).toBe(String(10));
		expect(sliderAry[0]?.getAttribute("value")).toBe(String(20));

		// Slider の直接 change は環境依存のためハンドラ呼び出しの代替検証は別途行う
		expect(sliderAry[0]?.getAttribute("value")).toBe(String(20));
	});

	test("MagnificationSlider sx、displayValueFactor、strMagnificationSymbol、valueLabelDisplayを追加で設定した場合", async () => {
		const user = userEvent.setup();
		render(
			<MagnificationSlider
				sx={{ left: "80%" }}
				maxValue={400}
				minValue={1}
				increment={1}
				magnification={1}
				displayValueFactor={1}
				strMagnificationSymbol="x"
				valueLabelDisplay="on"
				handleChangeSliderEvent={handleChangeMagnificatonSlider}
				handleOnClickAddEvent={handleOnClickMagnificatonAdd}
				handleOnClickRemoveEvent={handleOnClickMagnificatonRemove}
			/>,
		);

		const buttonAry = screen.getAllByRole("button");
		const sliderAry = screen.getAllByRole("slider");
		nowValue = 5;
		stepSlider = Number(sliderAry[0]?.getAttribute("step"));

		const stackRoot = document.querySelector(".magnificationslider");
		expect(stackRoot).not.toBeNull();
		if (stackRoot) {
			expect(getComputedStyle(stackRoot).left).toBe("80%");
		}
		expect(screen.queryByText("1x")).not.toBeNull();
		const valueLabel = document.querySelector(".MuiSlider-valueLabel");
		expect(valueLabel).not.toBeNull();

		// +ボタン (userEventで操作)
		await user.click(buttonAry[0]);
		expect(setSliderAlpha).toBeCalledWith(6);
		expect(screen.queryByTestId("AddCircleOutlineIcon")).not.toBeNull();
		expect(setSliderAlpha).toBeCalledWith(6);
		expect(screen.queryByTestId("AddCircleOutlineIcon")).not.toBeNull();

		// -ボタンクリック
		await user.click(buttonAry[1]);
		expect(setSliderAlpha).toBeCalledWith(4);
		expect(screen.queryByTestId("RemoveCircleOutlineIcon")).not.toBeNull();
		expect(sliderAry[0]?.getAttribute("max")).toBe(String(400));
		expect(sliderAry[0]?.getAttribute("min")).toBe(String(1));
		expect(sliderAry[0]?.getAttribute("step")).toBe(String(1));
		expect(sliderAry[0]?.getAttribute("value")).toBe(String(1));

		// Slider の change は環境依存のためここでは直接 change を行わない
		expect(sliderAry[0]?.getAttribute("value")).toBe(String(1));
	});

	test("MagnificationSlider スライダー操作時、値が変更された場合", async () => {
		const user = userEvent.setup();
		const handleAdd = vi.fn();
		const handleRemove = vi.fn();
		const handleChange = vi.fn();

		render(
			<MagnificationSlider
				maxValue={100}
				minValue={10}
				increment={10}
				magnification={0.5}
				handleChangeSliderEvent={handleChange}
				handleOnClickAddEvent={handleAdd}
				handleOnClickRemoveEvent={handleRemove}
			/>,
		);

		const slider = screen.getByRole("slider");
		// キーボードで操作して onChange が呼ばれることを確認
		await user.click(slider);
		await user.keyboard("{ArrowUp}");
		expect(handleChange).toHaveBeenCalled();
	});

	test("MagnificationSlider スライダー操作時、上限を上回る値に変更された場合", async () => {
		render(
			<MagnificationSlider
				maxValue={100}
				minValue={10}
				increment={10}
				magnification={0.5}
				handleChangeSliderEvent={handleChangeMagnificatonSlider}
				handleOnClickAddEvent={handleOnClickMagnificatonAdd}
				handleOnClickRemoveEvent={handleOnClickMagnificatonRemove}
			/>,
		);

		const slider = screen.getByRole("slider");
		// 大きな値で change を発火させ、内部で max に丸められることを期待
		fireEvent.change(slider, { target: { value: 1000 } });
		expect(setSliderAlpha).toBeCalledWith(100);
	});

	test("MagnificationSlider スライダー操作時、下限を下回る値に変更された場合", async () => {
		render(
			<MagnificationSlider
				maxValue={100}
				minValue={10}
				increment={10}
				magnification={0.5}
				handleChangeSliderEvent={handleChangeMagnificatonSlider}
				handleOnClickAddEvent={handleOnClickMagnificatonAdd}
				handleOnClickRemoveEvent={handleOnClickMagnificatonRemove}
			/>,
		);

		const slider = screen.getByRole("slider");
		// 小さな値で change を発火させ、内部で min に丸められることを期待
		fireEvent.change(slider, { target: { value: 1 } });
		expect(setSliderAlpha).toBeCalledWith(10);
	});

	test("MagnificationSlider スライダー操作時、値が変更されなかった場合", async () => {
		const user = userEvent.setup();
		const handleAdd = vi.fn();
		const handleRemove = vi.fn();
		const handleChange = vi.fn();
		const parentClickHandler = vi.fn();

		render(
			<div onClick={parentClickHandler}>
				<MagnificationSlider
					maxValue={100}
					minValue={10}
					increment={10}
					magnification={0.5}
					handleChangeSliderEvent={handleChange}
					handleOnClickAddEvent={handleAdd}
					handleOnClickRemoveEvent={handleRemove}
				/>
			</div>,
		);

		const slider = screen.getByRole("slider");
		await user.click(slider);
		// ここでは操作を行わず、handleChange に意味のある数値引数が渡されていないことを確認する
		const numericCalls = handleChange.mock.calls.filter((args) => {
			const v = args[1];
			return typeof v === "number" && Number.isFinite(v);
		});
		expect(numericCalls.length).toBe(0);
		expect(parentClickHandler).not.toHaveBeenCalled();
	});

	test("MagnificationSlider スライダークリックは親に伝搬しない", async () => {
		const user = userEvent.setup();
		const handleAdd = vi.fn();
		const handleRemove = vi.fn();
		const handleChange = vi.fn();
		const parentClickHandler = vi.fn();

		render(
			<div onClick={parentClickHandler}>
				<MagnificationSlider
					maxValue={100}
					minValue={10}
					increment={10}
					magnification={0.2}
					handleChangeSliderEvent={handleChange}
					handleOnClickAddEvent={handleAdd}
					handleOnClickRemoveEvent={handleRemove}
				/>
			</div>,
		);

		const slider = screen.getByRole("slider");
		await user.click(slider);
		expect(parentClickHandler).not.toHaveBeenCalled();
	});

	test("MagnificationSlider valueLabelDisplay='auto' ではカーソルを合わせると値ラベルが開く", async () => {
		const user = userEvent.setup();
		render(
			<MagnificationSlider
				maxValue={100}
				minValue={1}
				increment={10}
				magnification={1}
				displayValueFactor={1}
				strMagnificationSymbol="x"
				valueLabelDisplay="auto"
				handleChangeSliderEvent={() => {}}
				handleOnClickAddEvent={() => {}}
				handleOnClickRemoveEvent={() => {}}
			/>,
		);

		expect(
			document.querySelector('[class*="MuiSlider-valueLabelOpen"]'),
		).toBeNull();

		const thumb = document.querySelector(".MuiSlider-thumb");
		if (thumb) {
			await user.hover(thumb);
		}
		await waitFor(() => {
			expect(
				document.querySelector('[class*="MuiSlider-valueLabelOpen"]'),
			).not.toBeNull();
		});
	});

	test("MagnificationSlider valueLabelDisplay='off' では値ラベルが表示されない", async () => {
		const user = userEvent.setup();
		render(
			<MagnificationSlider
				maxValue={100}
				minValue={10}
				increment={10}
				magnification={0.2}
				valueLabelDisplay="off"
				handleChangeSliderEvent={() => {}}
				handleOnClickAddEvent={() => {}}
				handleOnClickRemoveEvent={() => {}}
			/>,
		);

		expect(document.querySelector(".MuiSlider-valueLabel")).toBeNull();

		// カーソルを合わせても表示されない
		const thumb = document.querySelector(".MuiSlider-thumb");
		if (thumb) {
			await user.hover(thumb);
		}
		await waitFor(() => {
			expect(
				document.querySelector('[class*="MuiSlider-valueLabelOpen"]'),
			).toBeNull();
		});
	});
});
