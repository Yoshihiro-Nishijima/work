import { describe, expect, test } from "vitest";
import { validateUpload } from "~/features/recipe/validators/validateUpload";

const servers = ["serverA"];
describe("validateUploadの確認", async () => {
	test("enabled=true,存在するserverの場合、成功", async () => {
		const uploads = [
			{
				enabled: true,
				server: "serverA",
				defectImages: false,
				umMarker: false,
			},
		];
		const errors = validateUpload(uploads, servers);
		expect(errors.length).toEqual(0);
	});

	test("enabled=false,存在しないserverの場合、成功", async () => {
		const uploads = [
			{
				enabled: false,
				server: "serverB",
				defectImages: false,
				umMarker: false,
			},
		];
		const errors = validateUpload(uploads, servers);
		expect(errors.length).toEqual(0);
	});

	test("enabled=true,存在しないserverの場合、失敗", async () => {
		const uploads = [
			{
				enabled: true,
				server: "serverB",
				defectImages: false,
				umMarker: false,
			},
		];
		const errors = validateUpload(uploads, servers);
		expect(errors.length).toEqual(1);
	});
});
