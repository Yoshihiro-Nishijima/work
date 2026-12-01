import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";

import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useResultName from "~/features/misc/hooks/useResultName";
import { selectedDefectAtom } from "~/features/misc/hooks/useSelectedDefect";
import * as getFovInfo from "~/features/recipe/api/getFovInfo";
import type { modeFov } from "~/features/recipe/types/modeFov";
import { useSFovInfo } from "~/features/s-fov-info/hooks/useSFovInfo";
import type { SFovInfoParam } from "~/features/s-fov-info/types";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import * as useTrainingMode from "~/features/training-mode/hooks/useTrainingMode";

import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "20221116_153000_yamasaki_Unique001_matching";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const selectedFovDefault = {
	imageid: 1,
	mfovno: 1,
	sfovno: 1,
	areano: 1,
	seqno: 1,
	indexX: 4,
	indexY: 0,
	coordX: 3140214,
	coordY: 7698036,
	defectNum: 5,
};

const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov: selectedFovDefault,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const mfovnoForSEMImage: number | undefined = 2;
const defectmfovnoForSEMImage: number | undefined = 4;
const useMfovnoForSEMImageSpyDefault = {
	mfovnoForSEMImage,
	setMfovnoForSEMImage: vi.fn(),
};

const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const sfovnoForSEMImage: number | undefined = 3;
const defectsfovnoForSEMImage: number | undefined = 5;
const useSfovnoForSEMImageSpyDefault = {
	sfovnoForSEMImage,
	setSfovnoForSEMImage: vi.fn(),
	initSFovViewSEMImageInfo: vi.fn(),
};

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const sFovViewModal = {
	isSFovViewModalOpen: true,
	updateSFovViewModalOpen: vi.fn(),
};

const resultFovInfo: modeFov = {
	imageNo: 5,
	mfovNo: 1,
	sfovNo: 7,
	areaNo: 3,
	chipX: -1,
	chipY: 2,
	sfovX: 1000,
	sfovY: 2000,
	seqNo: 6,
	pixelSize: 4,
	scanMode: "TVx16",
	frame: 1,
};
const controller = new AbortController();
const param: SFovInfoParam = {
	resultName,
	mFovNo: mfovnoForSEMImage,
	sFovNo: sfovnoForSEMImage,
};
const defectParam: SFovInfoParam = {
	resultName,
	mFovNo: defectmfovnoForSEMImage,
	sFovNo: defectsfovnoForSEMImage,
};
const getFovInfoSpy = vi.spyOn(getFovInfo, "getFovInfo");

type CalledType = "success" | "fail" | "none";

const assertResult = (
	result: {
		current: modeFov | undefined;
	},
	calledType: CalledType,
	param?: SFovInfoParam,
) => {
	if (calledType === "success") {
		expect(getFovInfoSpy).toBeCalledWith(param, controller.signal);
		expect(result.current?.imageNo).toEqual(resultFovInfo.imageNo);
		expect(result.current?.mfovNo).toEqual(resultFovInfo.mfovNo);
		expect(result.current?.sfovNo).toEqual(resultFovInfo.sfovNo);
		expect(result.current?.areaNo).toEqual(resultFovInfo.areaNo);
		expect(result.current?.chipX).toEqual(resultFovInfo.chipX);
		expect(result.current?.chipY).toEqual(resultFovInfo.chipY);
		expect(result.current?.sfovX).toEqual(resultFovInfo.sfovX);
		expect(result.current?.sfovY).toEqual(resultFovInfo.sfovY);
		expect(result.current?.seqNo).toEqual(resultFovInfo.seqNo);
		expect(result.current?.pixelSize).toEqual(resultFovInfo.pixelSize);
		expect(result.current?.frame).toEqual(resultFovInfo.frame);
	} else {
		calledType === "fail"
			? expect(getFovInfoSpy).toBeCalledWith(param, controller.signal)
			: expect(getFovInfoSpy).not.toBeCalled();
		expect(result.current?.imageNo).toBeUndefined();
		expect(result.current?.mfovNo).toBeUndefined();
		expect(result.current?.sfovNo).toBeUndefined();
		expect(result.current?.areaNo).toBeUndefined();
		expect(result.current?.chipX).toBeUndefined();
		expect(result.current?.chipY).toBeUndefined();
		expect(result.current?.sfovX).toBeUndefined();
		expect(result.current?.sfovY).toBeUndefined();
		expect(result.current?.seqNo).toBeUndefined();
		expect(result.current?.pixelSize).toBeUndefined();
		expect(result.current?.frame).toBeUndefined();
	}
};

const selectedDefectAtomSpy = vi.spyOn(selectedDefectAtom, "read");

const useTrainingModeSpy = vi.spyOn(useTrainingMode, "useTrainingMode");
const trainingModeDefault = {
	isTrainingMode: false,
	setTrainingMode: vi.fn(),
};

const selectedDefectDefault = {
	defectId: 0,
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 0,
	bottomRightY: 0,
	abnormality: 0,
	defectClass: 0,
	gray: 0,
	grayDiff: 0,
	width: 0,
	height: 0,
	layers: [],
	caughtBy: 0,
	src: "",
	coordX: 0,
	coordY: 0,
	chipX: 0,
	chipY: 0,
	mFOVno: defectmfovnoForSEMImage,
	sFOVno: defectsfovnoForSEMImage,
	defectNo: 0,
	area: 0,
};

describe("useSFovInfo", () => {
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期値確認(SFovViewModalOpen=true)", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "success", param);
		});
	});

	test("初期値確認(SFovViewModalOpen=false)", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);
		const sfovInfoParam: SFovInfoParam = {
			resultName,
			mFovNo: selectedFovDefault.mfovno,
			sFovNo: selectedFovDefault.sfovno,
		};

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "success", sfovInfoParam);
		});
	});

	test("useSFovInfo resultNameが空の場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "",
		});
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがtrue、mfovnoForSEMImageがundefinedの場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue({
			...useMfovnoForSEMImageSpyDefault,
			mfovnoForSEMImage: undefined,
		});
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがtrue、mfovnoForSEMImageが0の場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue({
			...useMfovnoForSEMImageSpyDefault,
			mfovnoForSEMImage: 0,
		});
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがfalse、selectedFovがundefinedの場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがfalse、selectedFov.mfovnoが0の場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: { ...selectedFovDefault, mfovno: 0 },
		});
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがtrue、sfovnoForSEMImageがundefinedの場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue({
			...useSfovnoForSEMImageSpyDefault,
			sfovnoForSEMImage: undefined,
		});
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがtrue、sfovnoForSEMImageが0の場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue({
			...useSfovnoForSEMImageSpyDefault,
			sfovnoForSEMImage: 0,
		});
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがfalse、selectedFovがundefinedの場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo isSFovViewModalOpenがfalse、selectedFov.sfovnoが0の場合、何もしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: { ...selectedFovDefault, sfovno: 0 },
		});
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "none");
		});
	});

	test("useSFovInfo getFovInfoがエラーの場合、取得結果をセットしない", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		getFovInfoSpy.mockRejectedValue(new Error("fail"));
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "fail", param);
		});
	});

	test("useSFovInfo getFovInfoが正常の場合、取得結果をセットする", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue(sFovViewModal);
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "success", param);
		});
	});

	test("useSFovInfo sfovviewModalなし、selectedFovなし、selectedDefectあり、getFovInfoが正常の場合、defectのfovNoの取得結果をセットする", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			...useMfovnoForSEMImageSpyDefault,
			mfovnoForSEMImage: 0,
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			...useSfovnoForSEMImageSpyDefault,
			sfovnoForSEMImage: 0,
		});
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(selectedDefectDefault);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), { wrapper });

		await waitFor(() => {
			assertResult(result, "success", defectParam);
		});
	});

	test("useSFovInfo sfovviewModalなし、trainingModeではない、selectedFovあり、selectedDefectなし、getFovInfoが正常の場合、取得結果をセットする", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue(trainingModeDefault);

		const { result } = renderHook(() => useSFovInfo(), { wrapper });

		await waitFor(() => {
			assertResult(result, "success", {
				resultName,
				mFovNo: selectedFovDefault.mfovno,
				sFovNo: selectedFovDefault.sfovno,
			});
			expect(getFovInfoSpy).not.toBeCalledWith(param, controller.signal);
		});
	});

	test("useSFovInfo trainingModeで選択中sFOVリストが空の場合は undefinedをセットする", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue({
			...trainingModeDefault,
			isTrainingMode: true,
		});

		const { result } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			expect(result.current).toBeUndefined();
		});
	});

	test("useSFovInfo trainingModeの場合は選択中sFOVリストの先頭Fovのパラメータで取得", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFovListForTraining: [
				{
					imageid: 0,
					mfovno: resultFovInfo.mfovNo,
					sfovno: resultFovInfo.sfovNo,
					areano: 0,
					seqno: 0,
					indexX: 0,
					indexY: 0,
					coordX: 0,
					coordY: 0,
					defectNum: undefined,
				},
			],
		});
		useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);
		useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
		useSFovViewModalSpy.mockReturnValue({
			...sFovViewModal,
			isSFovViewModalOpen: false,
		});
		getFovInfoSpy.mockResolvedValue(resultFovInfo);
		selectedDefectAtomSpy.mockReturnValue(undefined);
		useTrainingModeSpy.mockReturnValue({
			...trainingModeDefault,
			isTrainingMode: true,
		});

		const { result, rerender } = renderHook(() => useSFovInfo(), {});

		await waitFor(() => {
			assertResult(result, "success", {
				...param,
				mFovNo: resultFovInfo.mfovNo,
				sFovNo: resultFovInfo.sfovNo,
			});
			expect(getFovInfoSpy).toBeCalledTimes(1);
		});
		rerender();

		// 先頭のfovnoが変わらないので再取得しない
		expect(getFovInfoSpy).toBeCalledTimes(1);
	});
});
