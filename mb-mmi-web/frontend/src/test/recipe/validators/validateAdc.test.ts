import { describe, expect, test } from "vitest";
import { validateAdc } from "~/features/recipe/validators/validateAdc";

const models = ["modelA"];
describe("validateAdcの確認", async () => {
	test("enabled=true,存在するmodelの場合、成功", async () => {
		const adc = {
			enabled: true,
			model: "modelA",
			uploadClasses: [],
		};
		const errors = validateAdc(adc, models);
		expect(errors.length).toEqual(0);
	});

	test("enabled=false,存在しないmodelの場合、成功", async () => {
		const adc = {
			enabled: false,
			model: "modelB",
			uploadClasses: [],
		};
		const errors = validateAdc(adc, models);
		expect(errors.length).toEqual(0);
	});

	test("enabled=true,存在しないmodelの場合、失敗", async () => {
		const adc = {
			enabled: true,
			model: "modelB",
			uploadClasses: [],
		};
		const errors = validateAdc(adc, models);
		expect(errors.length).toEqual(1);
		expect(errors[0].loc).toEqual(["adc", "model"]);
	});
});
