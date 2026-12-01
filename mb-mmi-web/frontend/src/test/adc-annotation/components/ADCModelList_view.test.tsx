import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ADCModelList } from "~/features/adc-annotation/components/ADCModelList";
import * as useADCModels from "~/features/recipe/hooks/useADCModels";

type SelectProps = {
	label: string;
	item: string;
	setItem: (value: string) => void;
	selectOptions: string[];
	onOpen: () => void;
};

const selectMock = vi.fn();

vi.mock("~/components/elements", () => {
	return {
		Select: (props: SelectProps) => {
			selectMock(props);
			return <div data-testid="select-mock" />;
		},
	};
});

const useADCModelsSpy = vi.spyOn(useADCModels, "useADCModels");

const fetchAdcModelsMock = vi.fn();

const getLastSelectProps = (): SelectProps => {
	const calls = selectMock.mock.calls;
	if (calls.length === 0) {
		throw new Error("Select was not rendered");
	}
	return calls[calls.length - 1][0] as SelectProps;
};

describe("ADCModelList 表示・動作確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示: モデルリストが空の場合、空のSelectが表示されること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: [],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.label).toBe("Model");
		expect(props.item).toBe("");
		expect(props.selectOptions).toEqual([]);
		expect(props.setItem).toBe(setModel);
		expect(props.onOpen).toBe(fetchAdcModelsMock);
		expect(setModel).not.toHaveBeenCalled();
	});

	test("モデルリストが取得された場合: modelが未指定なら先頭モデルが自動選択されること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2", "model3"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="" setModel={setModel} />);

		expect(setModel).toHaveBeenCalledWith("model1");
	});

	test("モデルリストが取得された場合: modelが既に指定されていたら自動選択されないこと", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2", "model3"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="model2" setModel={setModel} />);

		expect(setModel).not.toHaveBeenCalled();
		const props = getLastSelectProps();
		expect(props.item).toBe("model2");
	});

	test("validModel: adcModelsに存在しないmodelの場合、空文字が表示されること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2", "model3"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="nonexistent" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.item).toBe("");
	});

	test("validModel: adcModelsに存在するmodelの場合、そのmodelが表示されること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2", "model3"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="model2" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.item).toBe("model2");
	});

	test("onOpen: Selectにはモデル更新のコールバックが設定されていること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="model1" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.onOpen).toBe(fetchAdcModelsMock);
	});

	test("Select変更: setModelコールバックが設定されていること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2", "model3"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="model1" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.setItem).toBe(setModel);
	});

	test("複数回のレンダリング: adcModelsが変更されても正しく動作すること", () => {
		const setModel = vi.fn();

		useADCModelsSpy.mockReturnValue({
			adcModels: [],
			fetchAdcModels: fetchAdcModelsMock,
		});
		const { rerender } = render(<ADCModelList model="" setModel={setModel} />);
		expect(setModel).not.toHaveBeenCalled();

		useADCModelsSpy.mockReturnValue({
			adcModels: ["model1", "model2"],
			fetchAdcModels: fetchAdcModelsMock,
		});
		rerender(<ADCModelList model="" setModel={setModel} />);
		expect(setModel).toHaveBeenCalledWith("model1");
	});

	test("空文字のmodel指定: adcModelsに空文字がある場合、validModelは空文字になること", () => {
		useADCModelsSpy.mockReturnValue({
			adcModels: ["", "model1", "model2"],
			fetchAdcModels: fetchAdcModelsMock,
		});

		const setModel = vi.fn();
		render(<ADCModelList model="" setModel={setModel} />);

		const props = getLastSelectProps();
		expect(props.item).toBe("");
	});
});
