import { Point, Rectangle } from "pixi.js";
import { describe, expect, test } from "vitest";
import type { DefectPoint } from "~/features/integrated-viewer-map/types";
import { QuadTree } from "~/features/integrated-viewer-map/utils/QuadTree";

describe("QuadTree", () => {
	describe("constructor", () => {
		test("デフォルトのcapacityで初期化されること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);
			expect(quadTree).toBeDefined();
			expect(quadTree.isEmpty()).toBe(true);
		});

		test("カスタムcapacityで初期化されること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 5);
			expect(quadTree).toBeDefined();
		});
	});

	describe("insert", () => {
		test("範囲内の欠陥点を追加できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);
			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };

			const result = quadTree.insert(defect);

			expect(result).toBe(true);
			expect(quadTree.isEmpty()).toBe(false);
		});

		test("範囲外の欠陥点は追加されないこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);
			const defect: DefectPoint = {
				x: 150,
				y: 150,
				defectId: 1,
				defectClass: 0,
			};

			const result = quadTree.insert(defect);

			expect(result).toBe(false);
			expect(quadTree.isEmpty()).toBe(true);
		});

		test("capacity以上の欠陥点を追加すると分割されること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 3);

			// capacity=3なので、4つ目で分割される
			for (let i = 0; i < 5; i++) {
				const defect: DefectPoint = {
					x: 10 + i * 5,
					y: 10 + i * 5,
					defectId: i,
					defectClass: 0,
				};
				const result = quadTree.insert(defect);
				expect(result).toBe(true);
			}

			const allDefects = quadTree.getAllDefects();
			expect(allDefects.length).toBe(5);
		});

		test("境界上の点を追加できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 0, y: 0, defectId: 1, defectClass: 0 },
				{ x: 100, y: 100, defectId: 2, defectClass: 0 },
				{ x: 0, y: 100, defectId: 3, defectClass: 0 },
				{ x: 100, y: 0, defectId: 4, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const allDefects = quadTree.getAllDefects();
			expect(allDefects.length).toBeGreaterThan(0);
		});
	});

	describe("query", () => {
		test("指定範囲内の欠陥点を取得できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 20, y: 20, defectId: 2, defectClass: 0 },
				{ x: 80, y: 80, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const range = new Rectangle(0, 0, 50, 50);
			const found = quadTree.query(range);

			expect(found.length).toBe(2);
			expect(found.some((d) => d.defectId === 1)).toBe(true);
			expect(found.some((d) => d.defectId === 2)).toBe(true);
			expect(found.some((d) => d.defectId === 3)).toBe(false);
		});

		test("範囲外の検索では空配列が返ること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);

			const range = new Rectangle(200, 200, 50, 50);
			const found = quadTree.query(range);

			expect(found.length).toBe(0);
		});

		test("分割後も正しく検索できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 2);

			// 複数の欠陥点を追加して分割を発生させる
			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 20, y: 20, defectId: 2, defectClass: 0 },
				{ x: 30, y: 30, defectId: 3, defectClass: 0 },
				{ x: 80, y: 80, defectId: 4, defectClass: 0 },
				{ x: 90, y: 90, defectId: 5, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const range = new Rectangle(5, 5, 30, 30);
			const found = quadTree.query(range);

			expect(found.length).toBe(3);
		});
	});

	describe("getNearestPoint", () => {
		test("最も近い欠陥点を取得できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 50, y: 50, defectId: 2, defectClass: 0 },
				{ x: 90, y: 90, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const position = new Point(48, 48);
			const nearest = quadTree.getNearestPoint(position, 10);

			expect(nearest).not.toBeNull();
			expect(nearest?.defectId).toBe(2);
		});

		test("radius範囲外に欠陥点がない場合はnullを返すこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 10, y: 10, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);

			const position = new Point(90, 90);
			const nearest = quadTree.getNearestPoint(position, 5);

			expect(nearest).toBeNull();
		});

		test("同一距離の場合、最初に見つかった点を返すこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 50, y: 40, defectId: 1, defectClass: 0 },
				{ x: 50, y: 60, defectId: 2, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const position = new Point(50, 50);
			const nearest = quadTree.getNearestPoint(position, 15);

			expect(nearest).not.toBeNull();
			expect([1, 2]).toContain(nearest?.defectId);
		});

		test("radiusを指定して検索範囲を制限できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 50, y: 50, defectId: 1, defectClass: 0 },
				{ x: 60, y: 60, defectId: 2, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const position = new Point(52, 52);
			const nearest = quadTree.getNearestPoint(position, 5);

			expect(nearest).not.toBeNull();
			expect(nearest?.defectId).toBe(1);
		});
	});

	describe("clear", () => {
		test("全ての欠陥点がクリアされること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 50, y: 50, defectId: 2, defectClass: 0 },
				{ x: 90, y: 90, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			expect(quadTree.isEmpty()).toBe(false);

			quadTree.clear();

			expect(quadTree.isEmpty()).toBe(true);
			expect(quadTree.getAllDefects().length).toBe(0);
		});

		test("分割後もクリアできること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 2);

			// 分割を発生させる
			for (let i = 0; i < 10; i++) {
				quadTree.insert({ x: i * 10, y: i * 10, defectId: i, defectClass: 0 });
			}

			quadTree.clear();

			expect(quadTree.isEmpty()).toBe(true);
		});

		test("drawedDefectsもクリアされること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);
			quadTree.pushDrawedDefectId(1);

			quadTree.clear();

			expect(quadTree.getAllDefects(false).length).toBe(0);
		});
	});

	describe("pushDrawedDefectId / getAllDefects", () => {
		test("描画済み欠陥IDを記録できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 50, y: 50, defectId: 2, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			quadTree.pushDrawedDefectId(1);

			const allDefects = quadTree.getAllDefects(true);
			const undrawedDefects = quadTree.getAllDefects(false);

			expect(allDefects.length).toBe(2);
			expect(undrawedDefects.length).toBe(1);
			expect(undrawedDefects[0].defectId).toBe(2);
		});

		test("getAllDefects(true)は描画済み含む全欠陥を返すこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);
			quadTree.pushDrawedDefectId(1);

			const allDefects = quadTree.getAllDefects(true);

			expect(allDefects.length).toBe(1);
			expect(allDefects[0].defectId).toBe(1);
		});

		test("getAllDefects(false)は未描画の欠陥のみ返すこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 20, y: 20, defectId: 2, defectClass: 0 },
				{ x: 30, y: 30, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			quadTree.pushDrawedDefectId(1);
			quadTree.pushDrawedDefectId(3);

			const undrawedDefects = quadTree.getAllDefects(false);

			expect(undrawedDefects.length).toBe(1);
			expect(undrawedDefects[0].defectId).toBe(2);
		});

		test("分割後でもgetAllDefects(false)は未描画の欠陥のみ返すこと", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 1);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 90, y: 10, defectId: 2, defectClass: 0 },
				{ x: 10, y: 90, defectId: 3, defectClass: 0 },
				{ x: 90, y: 90, defectId: 4, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			quadTree.pushDrawedDefectId(2);
			quadTree.pushDrawedDefectId(4);

			const undrawedDefects = quadTree.getAllDefects(false);
			const undrawedDefectIds = undrawedDefects
				.map((d) => d.defectId)
				.sort((a, b) => a - b);

			expect(undrawedDefects.length).toBe(2);
			expect(undrawedDefectIds).toEqual([1, 3]);
		});

		test("clearDrawedDefectIdsで描画済みIDをリセットできること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 1, defectClass: 0 },
				{ x: 20, y: 20, defectId: 2, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			quadTree.pushDrawedDefectId(1);
			expect(quadTree.getAllDefects(false).map((d) => d.defectId)).toEqual([2]);

			quadTree.clearDrawedDefectIds();
			expect(quadTree.getAllDefects(false).map((d) => d.defectId)).toEqual([
				1,
				2,
			]);
		});
	});

	describe("isEmpty", () => {
		test("初期状態では空であること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			expect(quadTree.isEmpty()).toBe(true);
		});

		test("欠陥点を追加すると空でなくなること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);

			expect(quadTree.isEmpty()).toBe(false);
		});

		test("クリア後は空になること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);
			quadTree.clear();

			expect(quadTree.isEmpty()).toBe(true);
		});

		test("分割されたノードの空判定が正しく動作すること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary, 2);

			// 分割を発生させる
			for (let i = 0; i < 5; i++) {
				quadTree.insert({ x: i * 20, y: i * 20, defectId: i, defectClass: 0 });
			}

			expect(quadTree.isEmpty()).toBe(false);

			quadTree.clear();

			expect(quadTree.isEmpty()).toBe(true);
		});
	});

	describe("複雑なシナリオ", () => {
		test("大量の欠陥点を扱えること", () => {
			const boundary = new Rectangle(0, 0, 1000, 1000);
			const quadTree = new QuadTree(boundary, 10);

			// 100個の欠陥点を追加
			for (let i = 0; i < 100; i++) {
				const defect: DefectPoint = {
					x: Math.random() * 1000,
					y: Math.random() * 1000,
					defectId: i,
					defectClass: 0,
				};
				quadTree.insert(defect);
			}

			const allDefects = quadTree.getAllDefects();
			expect(allDefects.length).toBe(100);

			const range = new Rectangle(400, 400, 200, 200);
			const found = quadTree.query(range);
			expect(found.length).toBeGreaterThanOrEqual(0);
		});

		test("同じ座標に複数の欠陥点を追加できること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: 50, y: 50, defectId: 1, defectClass: 0 },
				{ x: 50, y: 50, defectId: 2, defectClass: 0 },
				{ x: 50, y: 50, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				quadTree.insert(defect);
			}

			const allDefects = quadTree.getAllDefects();
			expect(allDefects.length).toBe(3);

			const nearest = quadTree.getNearestPoint(new Point(50, 50), 1);
			expect(nearest).not.toBeNull();
		});

		test("負の座標を含む範囲でも動作すること", () => {
			const boundary = new Rectangle(-100, -100, 200, 200);
			const quadTree = new QuadTree(boundary);

			const defects: DefectPoint[] = [
				{ x: -50, y: -50, defectId: 1, defectClass: 0 },
				{ x: 0, y: 0, defectId: 2, defectClass: 0 },
				{ x: 50, y: 50, defectId: 3, defectClass: 0 },
			];

			for (const defect of defects) {
				const result = quadTree.insert(defect);
				expect(result).toBe(true);
			}

			const allDefects = quadTree.getAllDefects();
			expect(allDefects.length).toBe(3);
		});

		test("queryの結果配列は累積されること", () => {
			const boundary = new Rectangle(0, 0, 100, 100);
			const quadTree = new QuadTree(boundary);

			const defect: DefectPoint = { x: 50, y: 50, defectId: 1, defectClass: 0 };
			quadTree.insert(defect);

			const existingResults: DefectPoint[] = [
				{ x: 10, y: 10, defectId: 99, defectClass: 0 },
			];
			const range = new Rectangle(40, 40, 20, 20);
			const found = quadTree.query(range, existingResults);

			expect(found.length).toBe(2);
			expect(found.some((d) => d.defectId === 99)).toBe(true);
			expect(found.some((d) => d.defectId === 1)).toBe(true);
		});
	});
});
