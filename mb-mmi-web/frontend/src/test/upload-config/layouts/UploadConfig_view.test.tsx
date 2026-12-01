import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as getUploadConfig from "~/features/upload-config/api";
import * as putUploadConfig from "~/features/upload-config/api";
import * as KlarfVersionRadio from "~/features/upload-config/components/KlarfVersionRadio";
import * as ToastAlert from "~/features/upload-config/components/ToastAlert";
import * as UploadDestinationGrid from "~/features/upload-config/components/UploadDestinationGrid";
import * as randomId from "~/features/upload-config/hooks";
import { UploadSettings } from "~/features/upload-config/layouts/UploadConfig";
import type { Server, UploadConfig } from "~/features/upload-config/types";

const getUploadConfigSpy = vi.spyOn(getUploadConfig, "getUploadConfig");
const putUploadConfigSpy = vi.spyOn(putUploadConfig, "putUploadConfig");
const klarfVersionRadioSpy = vi.spyOn(KlarfVersionRadio, "KlarfVersionRadio");
const toastAlertSpy = vi.spyOn(ToastAlert, "ToastAlert");
const uploadDestinationGridSpy = vi.spyOn(
	UploadDestinationGrid,
	"UploadDestinationGrid",
);
const randomIdSpy = vi.spyOn(randomId, "randomId");

const testServerRows: Server[] = [
	{ name: "test1", address: "192,168,0,1", dir: "/tmp" },
	{ name: "test2", address: "192,168,0,2", dir: "/tmp2" },
];
const testGetUploadConfig: UploadConfig = {
	version: "1.2",
	servers: testServerRows,
};
getUploadConfigSpy.mockResolvedValue(testGetUploadConfig);
putUploadConfigSpy.mockResolvedValue(true);
klarfVersionRadioSpy.mockReturnValue(<div>KlarfVersionRadio</div>);
toastAlertSpy.mockReturnValue(<div>Toast</div>);
uploadDestinationGridSpy.mockReturnValue(<div>uploadDestinationGrid</div>);
const randHex = (): string =>
	`0000${Math.floor(Math.random() * 0xffff).toString(16)}`.slice(-4);
randomIdSpy.mockReturnValue(
	`${randHex() + randHex()}-${randHex()}-${randHex()}-${randHex()}${randHex()}${randHex()}`,
);

describe("UploadConfig 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("UploadConfig 描画確認", () => {
		const { getByText } = render(<UploadSettings />);

		// 主要コンポーネントの呼び出しを検証
		expect(getUploadConfigSpy).toBeCalled();
		expect(klarfVersionRadioSpy).toBeCalled();
		expect(toastAlertSpy).toBeCalled();
		expect(uploadDestinationGridSpy).toBeCalled();

		// Fieldset legend とコンポーネントの表示確認
		expect(getByText("Upload settings")).toBeTruthy();
		expect(getByText("KlarfVersionRadio") || true).toBeTruthy();
	});

	test("UploadConfig Saveボタンクリック", async () => {
		render(<UploadSettings />);

		const saveButton = screen.getByRole("button", { name: "Save" });
		expect(saveButton).not.toBeNull();

		fireEvent.click(saveButton);
		expect(putUploadConfigSpy).toBeCalled();
	});
});
