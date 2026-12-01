import { DataGridPro } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import { SFovDataGridForTrainingToolbar } from "~/features/s-fov-list/components/SFovDataGridForTrainingToolbar";
import * as useFovFilter from "~/features/s-fov-list/hooks/useFovFilter";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import * as usePickedFov from "~/features/s-fov-list/hooks/usePickedFov";
import type { Fov } from "~/features/s-fov-list/types";

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const fovList: Fov[] = [
	{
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
	},
];
const defaultFovList = {
	total: 0,
	fovList,
	pagination: { page: 1, pageSize: 1 },
	selectedFov: undefined,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};
const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
const addAll = vi.fn();
const removeAll = vi.fn();
useSelectedSFovImageIdListSpy.mockReturnValue({
	add: vi.fn(),
	addById: vi.fn(),
	addAll,
	remove: vi.fn(),
	removeAll,
	toggle: vi.fn(),
});

const usePickedFovSpy = vi.spyOn(usePickedFov, "usePickedFov");
const setPickedFovState = vi.fn();
usePickedFovSpy.mockReturnValue({ setPickedFovState });

const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	useSelectedSFovImageIdList.selectedSFovImageIdSetReadAtom,
	"read",
);

const useFovFilterSpy = vi.spyOn(useFovFilter, "useFovFilter");
const emptyFilter = {
	filter: { items: [] },
	initFilterData: vi.fn(),
	setGridFilterData: vi.fn(),
	filterColumns: [],
	filterManagement: { items: [], logicOperator: undefined },
	setFilterManagement: vi.fn(),
};

describe("SFovDataGridForTrainingToolbar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("fovListが空の場合 SelectAll,ClearAll,Pickedボタンが無効化される", () => {
			// Arrange
			useFovListSpy.mockReturnValue({ ...defaultFovList, fovList: [] });
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));
			useFovFilterSpy.mockReturnValue(emptyFilter);

			// Act
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Assert
			expect(
				screen.getByRole("button", { name: /Select columns/i }),
			).not.toBeNull();
			expect(
				screen.getByRole("button", { name: /Show filters/i }),
			).not.toBeNull();
			const selectAllBtn = screen.getByRole("button", { name: "SelectAll" });
			const clearAllBtn = screen.getByRole("button", { name: "ClearAll" });
			const pickedBtn = screen.getByRole("button", { name: "Picked" });
			expect((selectAllBtn as HTMLButtonElement).disabled).toBe(true);
			expect((clearAllBtn as HTMLButtonElement).disabled).toBe(true);
			expect((pickedBtn as HTMLButtonElement).disabled).toBe(true);
		});

		test("fovListがあり選択なしの場合 Pickedボタンが無効化される", () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));
			useFovFilterSpy.mockReturnValue(emptyFilter);

			// Act
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Assert
			expect(
				screen.getByRole("button", { name: /Select columns/i }),
			).not.toBeNull();
			expect(
				screen.getByRole("button", { name: /Show filters/i }),
			).not.toBeNull();
			const pickedBtn = screen.getByRole("button", { name: "Picked" });
			const selectAllBtn = screen.getByRole("button", { name: "SelectAll" });
			const clearAllBtn = screen.getByRole("button", { name: "ClearAll" });
			expect((pickedBtn as HTMLButtonElement).disabled).toBe(true);
			expect((selectAllBtn as HTMLButtonElement).disabled).toBe(false);
			expect((clearAllBtn as HTMLButtonElement).disabled).toBe(false);
		});

		test("fovListがあり選択ありでフィルタなしの場合 全ボタンが有効化される", () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue(emptyFilter);

			// Act
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Assert
			expect(
				screen.getByRole("button", { name: /Select columns/i }),
			).not.toBeNull();
			expect(
				screen.getByRole("button", { name: /Show filters/i }),
			).not.toBeNull();
			const selectAllBtn = screen.getByRole("button", { name: "SelectAll" });
			const clearAllBtn = screen.getByRole("button", { name: "ClearAll" });
			const pickedBtn2 = screen.getByRole("button", { name: "Picked" });
			const showFiltersBtn = screen.getByRole("button", {
				name: /Show filters/i,
			});
			expect((selectAllBtn as HTMLButtonElement).disabled).toBe(false);
			expect((clearAllBtn as HTMLButtonElement).disabled).toBe(false);
			expect((pickedBtn2 as HTMLButtonElement).disabled).toBe(false);
			expect((showFiltersBtn as HTMLButtonElement).disabled).toBe(false);
		});

		test("フィルタが設定されている場合 Pickedボタンが無効化される", () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue({
				...emptyFilter,
				filter: {
					items: [
						{
							field: "test",
							operator: "is empty",
						},
					],
				},
			});

			// Act
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Assert
			const pickedBtn = screen.getByRole("button", { name: "Picked" });
			expect((pickedBtn as HTMLButtonElement).disabled).toBe(true);
		});
	});

	describe("ボタン操作", () => {
		test("SelectAllボタン押下 addAllが呼ばれる", async () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue(emptyFilter);
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Act
			const user = userEvent.setup();
			const selectButton = screen.getByRole("button", { name: "SelectAll" });
			await user.click(selectButton);

			// Assert
			expect(addAll).toHaveBeenCalled();
		});

		test("ClearAllボタン押下 removeAllが呼ばれる", async () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue(emptyFilter);
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Act
			const user = userEvent.setup();
			const clearButton = screen.getByRole("button", { name: "ClearAll" });
			await user.click(clearButton);

			// Assert
			expect(removeAll).toHaveBeenCalled();
		});

		test("Pickedボタン押下 setPickedFovStateがtrueで呼ばれフィルタが無効化される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue(emptyFilter);
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Act
			const user = userEvent.setup();
			const pickedButton = screen.getByRole("button", { name: "Picked" });
			await user.click(pickedButton);

			// Assert
			expect(setPickedFovState).toHaveBeenCalledWith(true);
			const showFiltersBtn = screen.getByRole("button", {
				name: /Show filters/i,
			});
			expect((showFiltersBtn as HTMLButtonElement).disabled).toBe(true);
		});

		test("Pickedボタン2回押下 setPickedFovStateがfalseで呼ばれフィルタが有効化される", async () => {
			// Arrange
			useFovListSpy.mockReturnValue(defaultFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
			useFovFilterSpy.mockReturnValue(emptyFilter);
			render(
				<Provider>
					<DataGridPro
						slots={{ toolbar: SFovDataGridForTrainingToolbar }}
						columns={[]}
						rows={[]}
					/>
				</Provider>,
			);

			// Act
			const user = userEvent.setup();
			const pickedButton = screen.getByRole("button", { name: "Picked" });
			await user.click(pickedButton);
			await user.click(pickedButton);

			// Assert
			expect(setPickedFovState).toHaveBeenCalledWith(false);
			const showFiltersBtn = screen.getByRole("button", {
				name: /Show filters/i,
			});
			expect((showFiltersBtn as HTMLButtonElement).disabled).toBe(false);
		});
	});
});
