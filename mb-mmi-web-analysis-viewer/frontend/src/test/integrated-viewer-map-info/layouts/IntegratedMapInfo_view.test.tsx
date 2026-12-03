import { cleanup, render, screen } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import * as ChipMap from "~/features/integrated-viewer-map-info/components/ChipMap";
import * as DefectInfoDataGrid from "~/features/integrated-viewer-map-info/components/DefectInfoDataGrid";
import * as DefectThumbnail from "~/features/integrated-viewer-map-info/components/DefectThumbnail";

import * as ControlButton from "~/features/integrated-viewer-map-info/components/ControlButton";
import * as WaferMap from "~/features/integrated-viewer-map-info/components/WaferMap";
import { IntegratedMapInfo } from "~/features/integrated-viewer-map-info/layouts/IntegratedMapInfo";
import * as SFovInfoDataGrid from "~/features/s-fov-info/components/SFovInfoDataGrid";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 0, pageSize: 10000 },
	selectedFov: undefined,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const waferMapSpy = vi.spyOn(WaferMap, "WaferMap");
waferMapSpy.mockReturnValue(<div>WaferMap</div>);
const chipMapSpy = vi.spyOn(ChipMap, "ChipMap");
chipMapSpy.mockReturnValue(<div>ChipMap</div>);
const defectThumbnailSpy = vi.spyOn(DefectThumbnail, "DefectThumbnail");
defectThumbnailSpy.mockReturnValue(<div>DefectThumbnail</div>);
const defectInfoDataGridSpy = vi.spyOn(
	DefectInfoDataGrid,
	"DefectInfoDataGrid",
);
defectInfoDataGridSpy.mockReturnValue(<div>DefectInfoDataGrid</div>);
const sFovInfoSpy = vi.spyOn(SFovInfoDataGrid, "SFovInfoDataGrid");
sFovInfoSpy.mockReturnValue(<div>sFovInfo</div>);
const controlButtonSpy = vi.spyOn(ControlButton, "ControlButton");
controlButtonSpy.mockReturnValue(<div>ControlButton</div>);

describe("IntegratedMapInfo Render確認", () => {
	beforeEach(() => {
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
		});
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useFovListSpy.mockReset();
	});
	afterAll(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("IntegratedMapInfo 描画確認(Defectサムネイル、ControlButton表示未指定)", () => {
		render(<IntegratedMapInfo />);

		// 基本コンポーネントが表示されていることを確認
		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("DefectThumbnail")).not.toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).not.toBeNull();
		expect(screen.queryByText("ControlButton")).not.toBeNull();

		// sFovInfoは表示されない
		expect(screen.queryByText("sFovInfo")).toBeNull();
	});

	test("IntegratedMapInfo 描画確認(Defectサムネイルあり、ControlButtonsなし)", () => {
		render(<IntegratedMapInfo hiddenControlBtn />);

		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("DefectThumbnail")).not.toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).not.toBeNull();

		// ControlButtonは非表示
		expect(screen.queryByText("ControlButton")).toBeNull();
	});

	test("IntegratedMapInfo 描画確認(Defectサムネイルなし, ControlButtonsあり)", () => {
		render(<IntegratedMapInfo hiddenDefectThumbnail />);

		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("sFovInfo")).not.toBeNull();
		expect(screen.queryByText("ControlButton")).not.toBeNull();

		// DefectThumbnail と DefectInfoDataGrid は非表示
		expect(screen.queryByText("DefectThumbnail")).toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).toBeNull();
	});

	test("IntegratedMapInfo 描画確認(Defectサムネイルあり, ControlButtonsあり)", () => {
		render(<IntegratedMapInfo />);

		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("DefectThumbnail")).not.toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).not.toBeNull();
		expect(screen.queryByText("ControlButton")).not.toBeNull();
	});

	test("IntegratedMapInfo sFOV選択有り 描画確認(Defectサムネイル表示部なし, SFovInfo表示あり)", () => {
		// sFOV選択データ作成
		const sFovList: Fov = {
			imageid: 1,
			mfovno: 1,
			sfovno: 1,
			areano: 1,
			seqno: 1,
			indexX: 0,
			indexY: 0,
			coordX: 100,
			coordY: 100,
			defectNum: 1,
		};
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: sFovList,
		});

		render(<IntegratedMapInfo hiddenDefectThumbnail />);

		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("sFovInfo")).not.toBeNull();

		// Defect関連は非表示
		expect(screen.queryByText("DefectThumbnail")).toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).toBeNull();
	});

	test("IntegratedMapInfo sFOV選択なし 描画確認(Defect付帯情報表示あり, Defectサムネイルあり, SFovInfo表示なし)", () => {
		render(<IntegratedMapInfo />);

		expect(screen.queryByText("WaferMap")).not.toBeNull();
		expect(screen.queryByText("ChipMap")).not.toBeNull();
		expect(screen.queryByText("DefectThumbnail")).not.toBeNull();
		expect(screen.queryByText("DefectInfoDataGrid")).not.toBeNull();

		// sFovInfoは非表示
		expect(screen.queryByText("sFovInfo")).toBeNull();
	});
});
