import { cleanup, render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
	convertSizeFilterItem,
	sizeFilterOperators,
} from "~/components/elements/SizeFilterOperator";

vi.mock("~/components/elements/Select", () => ({
	Select: ({
		item,
		setItem,
		selectOptions,
	}: {
		item: string;
		setItem: (value: string) => void;
		selectOptions: string[];
	}) => (
		<select
			data-testid="unit-select"
			value={item}
			onChange={(e) => setItem(e.target.value)}
		>
			{selectOptions.map((option) => (
				<option key={option} value={option}>
					{option}
				</option>
			))}
		</select>
	),
}));

describe("SizeFilterOperator", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("sizeFilterOperators", () => {
		test("8つのフィルタオペレーターが定義されている", () => {
			// Arrange & Act

			// Assert
			expect(sizeFilterOperators).toHaveLength(8);
			expect(sizeFilterOperators.map((op) => op.value)).toEqual([
				"=",
				"!=",
				"<",
				"<=",
				">",
				">=",
				"isEmpty",
				"isNotEmpty",
			]);
		});

		test("比較オペレーター(=, !=, <, <=, >, >=)はInputComponentを持つ", () => {
			// Arrange
			const comparisonOperators = sizeFilterOperators.slice(0, 6);

			// Act & Assert
			for (const op of comparisonOperators) {
				expect(op.InputComponent).toBeDefined();
			}
		});

		test("空値オペレーター(isEmpty, isNotEmpty)はInputComponentがnullを返す", () => {
			// Arrange
			const emptyOperators = sizeFilterOperators.slice(6);

			// Act & Assert
			for (const op of emptyOperators) {
				expect(op.InputComponent).toBeDefined();
				// biome-ignore lint/style/noNonNullAssertion: Definedであることを事前に確認しているため
				const Comp = op.InputComponent!;

				// 何もレンダリングされない（null）ことを検証
				const { container } = render(
					<Comp
						item={{ value: "", field: "diskSize", operator: op.value }}
						applyValue={vi.fn()}
					/>,
				);

				expect(container.firstChild).toBeNull();
			}
		});
	});

	describe("InputComponent", () => {
		const setupInputComponent = async (initialValue = "") => {
			const applyValue = vi.fn();
			const item = { value: initialValue, field: "diskSize", operator: "=" };
			const InputComponent = sizeFilterOperators[0].InputComponent;

			if (!InputComponent) {
				throw new Error("InputComponent is undefined");
			}

			const { rerender, getByRole, getByTestId } = render(
				<InputComponent item={item} applyValue={applyValue} />,
			);

			const user = userEvent.setup();
			const numberInput = getByRole("spinbutton", {
				name: "Value",
			}) as HTMLInputElement;
			const unitSelect = getByTestId("unit-select") as HTMLSelectElement;

			return { user, numberInput, unitSelect, applyValue, item, rerender };
		};

		describe("初期表示", () => {
			test("値が空の場合、数値は空でデフォルト単位はKBとなる", async () => {
				// Arrange & Act
				const { numberInput, unitSelect } = await setupInputComponent();

				// Assert
				expect(numberInput.value).toBe("");
				expect(unitSelect.value).toBe("KB");
			});

			test("数値と単位を含む値で正しく初期化される", async () => {
				// Arrange & Act
				const { numberInput, unitSelect } = await setupInputComponent("1.5 GB");

				// Assert
				expect(numberInput.value).toBe("1.5");
				expect(unitSelect.value).toBe("GB");
			});

			test("単位なしの数値のみの場合、デフォルト単位KBとして扱われる", async () => {
				// Arrange & Act
				const { numberInput, unitSelect } = await setupInputComponent("100");

				// Assert
				expect(numberInput.value).toBe("100");
				expect(unitSelect.value).toBe("KB");
			});

			test("小数点以下を含む値で正しく初期化される", async () => {
				// Arrange & Act
				const { numberInput, unitSelect } = await setupInputComponent("0.5 MB");

				// Assert
				expect(numberInput.value).toBe("0.5");
				expect(unitSelect.value).toBe("MB");
			});
		});

		describe("数値入力の変更", () => {
			test("正の整数を入力すると数値と単位が組み合わされる", async () => {
				// Arrange
				const { user, numberInput, applyValue } = await setupInputComponent();

				// Act
				await user.clear(numberInput);
				await user.type(numberInput, "100");

				// Assert
				expect(applyValue).toHaveBeenCalledWith({
					value: "100 KB",
					field: "diskSize",
					operator: "=",
				});
			});

			test("小数を入力すると数値と単位が組み合わされる", async () => {
				// Arrange
				const { user, numberInput, applyValue } = await setupInputComponent();

				// Act
				await user.clear(numberInput);
				await user.type(numberInput, "1.5");

				// Assert
				expect(applyValue).toHaveBeenLastCalledWith({
					value: "1.5 KB",
					field: "diskSize",
					operator: "=",
				});
			});

			test("0を入力できる", async () => {
				// Arrange
				const { user, numberInput, applyValue } = await setupInputComponent();

				// Act
				await user.clear(numberInput);
				await user.type(numberInput, "0");

				// Assert
				expect(applyValue).toHaveBeenCalledWith({
					value: "0 KB",
					field: "diskSize",
					operator: "=",
				});
			});

			test("入力をクリアすると空の値が適用される", async () => {
				// Arrange
				const { user, numberInput, applyValue } =
					await setupInputComponent("100 KB");

				// Act
				await user.clear(numberInput);

				// Assert
				expect(applyValue).toHaveBeenCalledWith({
					value: "",
					field: "diskSize",
					operator: "=",
				});
			});

			test("小数点以下2桁の値を入力できる", async () => {
				// Arrange
				const { user, numberInput, applyValue } = await setupInputComponent();

				// Act
				await user.clear(numberInput);
				await user.type(numberInput, "1.25");

				// Assert
				expect(applyValue).toHaveBeenLastCalledWith({
					value: "1.25 KB",
					field: "diskSize",
					operator: "=",
				});
			});
		});

		describe("単位の変更", () => {
			test("KBからMBに変更すると数値は維持されフォーマットが更新される", async () => {
				// Arrange
				const { user, numberInput, unitSelect, applyValue } =
					await setupInputComponent();
				await user.clear(numberInput);
				await user.type(numberInput, "100");

				// Act
				await user.selectOptions(unitSelect, "MB");

				// Assert
				expect(applyValue).toHaveBeenLastCalledWith({
					value: "100 MB",
					field: "diskSize",
					operator: "=",
				});
			});

			test("GBからTBに変更すると数値は維持されフォーマットが更新される", async () => {
				// Arrange
				const { user, numberInput, unitSelect, applyValue } =
					await setupInputComponent();
				await user.clear(numberInput);
				await user.type(numberInput, "1.5");
				await user.selectOptions(unitSelect, "GB");

				// Act
				await user.selectOptions(unitSelect, "TB");

				// Assert
				expect(applyValue).toHaveBeenLastCalledWith({
					value: "1.5 TB",
					field: "diskSize",
					operator: "=",
				});
			});

			test("数値が空のときに単位を変更してもフィルタ値は更新されない", async () => {
				// Arrange
				const { user, unitSelect, applyValue } = await setupInputComponent();
				const initialCallCount = applyValue.mock.calls.length;

				// Act
				await user.selectOptions(unitSelect, "GB");

				// Assert
				expect(applyValue).toHaveBeenCalledTimes(initialCallCount);
			});

			test("すべての単位(KB, MB, GB, TB)を選択できる", async () => {
				// Arrange
				const { user, numberInput, unitSelect, applyValue } =
					await setupInputComponent();
				await user.clear(numberInput);
				await user.type(numberInput, "1");

				// Act & Assert
				for (const unit of ["MB", "GB", "TB", "KB"]) {
					await user.selectOptions(unitSelect, unit);
					expect(applyValue).toHaveBeenLastCalledWith({
						value: `1 ${unit}`,
						field: "diskSize",
						operator: "=",
					});
				}
			});
		});
	});

	describe("convertSizeFilterItem", () => {
		describe("正常系", () => {
			test("KBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "1 KB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: ">=",
					value: "1024",
				});
			});

			test("MBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: "=",
					value: "1 MB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: "=",
					value: "1048576",
				});
			});

			test("GBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: "<",
					value: "1 GB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: "<",
					value: "1073741824",
				});
			});

			test("TBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: "<=",
					value: "1 TB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: "<=",
					value: "1099511627776",
				});
			});

			test("小数を含むMBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "1.5 MB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: ">=",
					value: "1572864",
				});
			});

			test("小数を含むGBをバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: "=",
					value: "2.5 GB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: "=",
					value: "2684354560",
				});
			});

			test("小数点以下2桁を含む値をバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "0.01 KB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: ">=",
					value: "10",
				});
			});

			test("0をバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: "=",
					value: "0 KB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result).toEqual({
					field: "diskSize",
					operator: "=",
					value: "0",
				});
			});
		});

		describe("境界値", () => {
			test("非常に大きな値(999TB)をバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "999 TB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result.value).toBe("1098412116148224");
			});

			test("非常に小さな値(0.001KB)をバイト数に変換する", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "0.001 KB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				expect(result.value).toBe("1");
			});

			test("バイト数への変換時に小数はMath.floorで切り捨てられる", () => {
				// Arrange
				const item = {
					field: "diskSize",
					operator: ">=",
					value: "1.999 KB",
				};

				// Act
				const result = convertSizeFilterItem(item);

				// Assert
				// 1.999 * 1024 = 2046.976 → Math.floor → 2046
				expect(result.value).toBe("2046");
			});
		});
	});
});
