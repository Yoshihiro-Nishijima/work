import { userEvent } from "@storybook/test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";

import { IntegratedSFovViewModal } from "~/features/integrated-viewer-sfov-view/layouts/IntegratedSFovViewModal";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useSEMImage from "~/features/s-fov-image/hooks/useSEMImage";
import * as SFovViewImage from "~/features/s-fov-image/layouts/SFovViewImage";
import * as SFovViewAdditionalInfo from "~/features/sfov-view-additional-info/layouts/SFovViewAdditionalInfo";

const sFovViewImageSpy = vi.spyOn(SFovViewImage, "SFovViewImage");
sFovViewImageSpy.mockReturnValue(<div>SFovViewImage</div>);
const sFovViewAdditionalInfoSpy = vi.spyOn(
	SFovViewAdditionalInfo,
	"SFovViewAdditionalInfo",
);
sFovViewAdditionalInfoSpy.mockReturnValue(<div>SFovViewAdditionalInfo</div>);
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);

const useSetSEMImageSpy = vi.spyOn(useSEMImage, "useSetSEMImage");
const reset = vi.fn();
useSetSEMImageSpy.mockReturnValue({
	setChipIndex: vi.fn(),
	setFovNo: vi.fn(),
	setCoord: vi.fn(),
	reset,
});

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

describe("IntegratedSFovViewModal Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("IntegratedSFovViewModal 描画確認", async () => {
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: true,
			updateSFovViewModalOpen: vi.fn(),
		});
		const { container } = render(<IntegratedSFovViewModal />);
		// snapshotでは確認できないため、screenで確認する
		await waitFor(() => {
			expect(screen.queryByText("SFovViewImage")).toBeTruthy();
			expect(screen.queryByText("SFovViewAdditionalInfo")).toBeTruthy();
		});
	});
	test("IntegratedSFovViewModal 閉じた後描画確認", async () => {
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		const { container } = render(<IntegratedSFovViewModal />);
		// snapshotでは確認できないため、screenで確認する
		await waitFor(() => {
			expect(screen.queryByText("SFovViewImage")).toBeFalsy();
			expect(screen.queryByText("SFovViewAdditionalInfo")).toBeFalsy();
		});
	});
	test("IntegratedSFovViewModal 閉じる確認", async () => {
		const updateSFovViewModalOpenFn = vi.fn();
		const setSfovnoForSEMImageFn = vi.fn();
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: true,
			updateSFovViewModalOpen: updateSFovViewModalOpenFn,
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: undefined,
			setSfovnoForSEMImage: setSfovnoForSEMImageFn,
			initSFovViewSEMImageInfo: vi.fn(),
		});
		const { container } = render(<IntegratedSFovViewModal />);
		const user = userEvent.setup();
		user.click(screen.getByRole("button"));
		await waitFor(() => {
			expect(updateSFovViewModalOpenFn).toBeCalledWith(false);
			expect(setSfovnoForSEMImageFn).toBeCalledWith(undefined);
			expect(reset).toBeCalled();
		});
	});
});
