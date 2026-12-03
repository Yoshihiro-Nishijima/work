import { describe, expect, test } from "vitest";
import {
	type ErrorMessage,
	isErrorMessage,
} from "~/components/types/ErrorMessageType";

describe("ErrorMessageType", () => {
	describe("isErrorMessage", () => {
		test("正常系: 有効な ErrorMessage 配列", () => {
			// Arrange
			const validErrorMessage: ErrorMessage = [
				{
					loc: ["field1", 0, "nested"],
					msg: "エラーメッセージ",
					type: "value_error",
				},
				{
					loc: [1, "another"],
					msg: "別のエラー",
					type: "type_error",
				},
			];

			// Act
			const result = isErrorMessage(validErrorMessage);

			// Assert
			expect(result).toBe(true);
		});

		test("正常系: 空配列", () => {
			// Arrange
			const emptyArray: ErrorMessage = [];

			// Act
			const result = isErrorMessage(emptyArray);

			// Assert
			expect(result).toBe(true);
		});

		test("正常系: loc が空配列の ErrorMessageDetail", () => {
			// Arrange
			const validWithEmptyLoc = [
				{
					loc: [],
					msg: "メッセージ",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(validWithEmptyLoc);

			// Assert
			expect(result).toBe(true);
		});

		test("正常系: loc に string のみを含む", () => {
			// Arrange
			const stringOnlyLoc = [
				{
					loc: ["field1", "field2", "field3"],
					msg: "メッセージ",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(stringOnlyLoc);

			// Assert
			expect(result).toBe(true);
		});

		test("正常系: loc に number のみを含む", () => {
			// Arrange
			const numberOnlyLoc = [
				{
					loc: [0, 1, 2],
					msg: "メッセージ",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(numberOnlyLoc);

			// Assert
			expect(result).toBe(true);
		});

		test("異常系: 配列ではない値 - null", () => {
			// Arrange
			const notArray = null;

			// Act
			const result = isErrorMessage(notArray);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 配列ではない値 - undefined", () => {
			// Arrange
			const notArray = undefined;

			// Act
			const result = isErrorMessage(notArray);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 配列ではない値 - オブジェクト", () => {
			// Arrange
			const notArray = { loc: ["field"], msg: "message", type: "error" };

			// Act
			const result = isErrorMessage(notArray);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 配列ではない値 - 文字列", () => {
			// Arrange
			const notArray = "not an array";

			// Act
			const result = isErrorMessage(notArray);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 配列ではない値 - 数値", () => {
			// Arrange
			const notArray = 123;

			// Act
			const result = isErrorMessage(notArray);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 要素が null", () => {
			// Arrange
			const nullElement = [null];

			// Act
			const result = isErrorMessage(nullElement);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 要素が undefined", () => {
			// Arrange
			const undefinedElement = [undefined];

			// Act
			const result = isErrorMessage(undefinedElement);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 要素がプリミティブ型", () => {
			// Arrange
			const primitiveElement = ["string", 123, true];

			// Act
			const result = isErrorMessage(primitiveElement);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: loc プロパティが存在しない", () => {
			// Arrange
			const missingLoc = [
				{
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(missingLoc);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: loc が配列ではない", () => {
			// Arrange
			const invalidLoc = [
				{
					loc: "not-array",
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidLoc);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: loc に string, number 以外の値を含む - boolean", () => {
			// Arrange
			const invalidLocItem = [
				{
					loc: ["field", true],
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidLocItem);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: loc に string, number 以外の値を含む - オブジェクト", () => {
			// Arrange
			const invalidLocItem = [
				{
					loc: ["field", { nested: "value" }],
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidLocItem);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: loc に string, number 以外の値を含む - null", () => {
			// Arrange
			const invalidLocItem = [
				{
					loc: ["field", null],
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidLocItem);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: msg プロパティが存在しない", () => {
			// Arrange
			const missingMsg = [
				{
					loc: ["field"],
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(missingMsg);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: msg が string ではない - number", () => {
			// Arrange
			const invalidMsg = [
				{
					loc: ["field"],
					msg: 123,
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidMsg);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: msg が string ではない - null", () => {
			// Arrange
			const invalidMsg = [
				{
					loc: ["field"],
					msg: null,
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(invalidMsg);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: type プロパティが存在しない", () => {
			// Arrange
			const missingType = [
				{
					loc: ["field"],
					msg: "message",
				},
			];

			// Act
			const result = isErrorMessage(missingType);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: type が string ではない - number", () => {
			// Arrange
			const invalidType = [
				{
					loc: ["field"],
					msg: "message",
					type: 123,
				},
			];

			// Act
			const result = isErrorMessage(invalidType);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: type が string ではない - null", () => {
			// Arrange
			const invalidType = [
				{
					loc: ["field"],
					msg: "message",
					type: null,
				},
			];

			// Act
			const result = isErrorMessage(invalidType);

			// Assert
			expect(result).toBe(false);
		});

		test("異常系: 複数要素の配列で一部が無効", () => {
			// Arrange
			const mixedArray = [
				{
					loc: ["field"],
					msg: "message",
					type: "error",
				},
				{
					loc: ["field2"],
					msg: 123, // 無効
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(mixedArray);

			// Assert
			expect(result).toBe(false);
		});

		test("境界値: 空文字列を含む ErrorMessageDetail", () => {
			// Arrange
			const emptyStrings = [
				{
					loc: [""],
					msg: "",
					type: "",
				},
			];

			// Act
			const result = isErrorMessage(emptyStrings);

			// Assert
			expect(result).toBe(true);
		});

		test("境界値: 負の数値を含む loc", () => {
			// Arrange
			const negativeNumber = [
				{
					loc: [-1, -100],
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(negativeNumber);

			// Assert
			expect(result).toBe(true);
		});

		test("境界値: 0 を含む loc", () => {
			// Arrange
			const zeroInLoc = [
				{
					loc: [0],
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(zeroInLoc);

			// Assert
			expect(result).toBe(true);
		});

		test("境界値: 大きな配列（多数の要素）", () => {
			// Arrange
			const largeArray = Array.from({ length: 1000 }, (_, i) => ({
				loc: [i],
				msg: `message${i}`,
				type: `type${i}`,
			}));

			// Act
			const result = isErrorMessage(largeArray);

			// Assert
			expect(result).toBe(true);
		});

		test("境界値: 大きな配列で最後の要素のみ無効", () => {
			// Arrange
			const largeArrayWithInvalidLast = [
				...Array.from({ length: 999 }, (_, i) => ({
					loc: [i],
					msg: `message${i}`,
					type: `type${i}`,
				})),
				{
					loc: [999],
					msg: null, // 無効
					type: "type999",
				},
			];

			// Act
			const result = isErrorMessage(largeArrayWithInvalidLast);

			// Assert
			expect(result).toBe(false);
		});

		test("エッジケース: loc に非常に長い配列", () => {
			// Arrange
			const longLocArray = [
				{
					loc: Array.from({ length: 100 }, (_, i) => i),
					msg: "message",
					type: "error",
				},
			];

			// Act
			const result = isErrorMessage(longLocArray);

			// Assert
			expect(result).toBe(true);
		});

		test("エッジケース: 余分なプロパティが含まれる", () => {
			// Arrange
			const extraProperties = [
				{
					loc: ["field"],
					msg: "message",
					type: "error",
					extra: "extra-value",
					another: 123,
				},
			];

			// Act
			const result = isErrorMessage(extraProperties);

			// Assert
			expect(result).toBe(true);
		});
	});
});
