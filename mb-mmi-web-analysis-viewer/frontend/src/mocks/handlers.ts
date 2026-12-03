// 保存済みmodelNameを記憶する配列
const savedModelNames: string[] = [];
import { delay, http, HttpResponse, type JsonBodyType } from "msw";
import { Point } from "pixi.js";

import type { RangedDefectInfo } from "~/features/defect-list/types";
import type { Filter, SearchParam } from "~/features/job-manager-info/types";
import type { LoginParam } from "~/features/login/types";
import type { LoginedUser } from "~/features/users/types";

import { tableFromArrays, tableToIPC } from "@apache-arrow/ts";
import type { PutCategoriesByIdParam } from "~/features/adc-annotation/types";
import type { CreateDatasetParam } from "~/features/ai-training/api/createDataset";
import { isNumber } from "~/utils/numUtils";
import adc_list from "./adc_list.json";
import areaList from "./area_list.json";
import chipDefects from "./chipDefects.json";
import clippingImage from "./clippingImage.png";
import clippingImage2 from "./clippingImage2.png";
// import { defaultCommon } from '../recipe/common'
// import { defaultMode } from '../recipe/mode'
import datasetDefect from "./dataset_defect.json";
import datasets from "./datasets.json";
import defect from "./defect.json";
import defectDisplay from "./defect_display.json";
import delete_job from "./delete-job.json";
import design from "./design.json";
import fov from "./fov.json";
import fovinfo from "./fovinfo.json";
import { getSFovThumbnail } from "./getSFovThumbnail";
import groupedDefects from "./groupedDefects_lv_1.json";
import groupedDefects_l2 from "./groupedDefects_lv_2.json";
import groupedDefects_l3 from "./groupedDefects_lv_3.json";
import idno from "./idno.json";
import idw from "./idw.json";
import idw_tatenaga from "./idw_tatenaga.json";
import images_defectInfo from "./images_defect-info.json";
import jobs from "./jobs.json";
// import mfov from './mfov.json'
// import mfov_50 from './mfov_50.json'
// import mfov_100 from './mfov_100.json'
// import mfov_500 from './mfov_500.json'
import mfov_1000 from "./mfov_1000.json";
// import mfov_2500 from './mfov_2500.json'
// import mfov_5000 from './mfov_5000.json'
// import mfov_10000 from './mfov_10000.json'
// import mfov_70000 from './mfov_70000.json'
import mfovs_tatenaga from "./mfovs_tatenaga.json";
import modeParam from "./mmi_mode_param.json";
import node from "./node-list.json";
import progressMonitorRecord from "./progressMonitorRecord.json";
import recipeCommon from "./recipe_common.json";
import recipeMode from "./recipe_mode_param.json";
import record from "./record.json";
import record_tatenaga from "./record_tatenaga.json";
import reexecute_error from "./reexecute_error.json";
import reference_offset from "./reference_offset.json";
import results from "./results.json";
import retestrun_error from "./retestrun_error.json";
import segmentation_image from "./segmentation_image.png";
import segmentation_sem_image from "./segmentation_sem_image.bmp";
import sfov_defects_image_1 from "./sfov_defects_image_1.bmp";
import sfov_image_1 from "./sfov_image_1.bmp";
import sfov_image_2 from "./sfov_image_2.bmp";
import sfov_intermediate_image_1 from "./sfov_intermediate_image_1.png";
import sfov_overlay_image_1 from "./sfov_overlay_image_1.bmp";
import sfov_overlay_image_2 from "./sfov_overlay_image_2.bmp";
import sfov_overlay_image_update_1 from "./sfov_overlay_image_update_1.bmp";
import sfov_potential_image_1 from "./sfov_potential_image_1.png";
import sfov_thumbnail_clip_image from "./sfov_thumbnail_clip_image.png";
import sfov_thumbnail_image from "./sfov_thumbnail_image.png";
import sfovs from "./sfovs.json";
import sprite_sheet_1 from "./sprite_sheet_1.png";
import sprite_sheet_2 from "./sprite_sheet_2.png";
import sprite_sheet_3 from "./sprite_sheet_3.png";
import testrun_defectInfo from "./testrun_defect-info.json";
import tooldata from "./tooldata.json";
import training_execute from "./training-execute.json";
import trainings from "./training-list.json";
import training_params from "./training-params.json";
import training_sfovs from "./training-sfovs.json";
import trainings_job from "./trainings-job.json";
import upload from "./upload.json";

/**
 * 疑似乱数で 0以上 max未満 の範囲の整数を生成
 * @param max 最大値
 * @returns 議事乱数で生成した整数
 */
function getRandomInt(max: number): number {
	return Math.floor(Math.random() * max);
}

const defectActionCount = 0;
let trainingDeleteCount = 0;
let trainingStartCount = 0;
const deletedResultJobNames: string[] = [];
const deletedDatasetNames: string[] = [];
const lockResultsJobNames: string[] = [];
const retryDeleteJobNames: string[] = [];
const lockToolDataJobNames: string[] = [];

export const sfovDefectsImage1ImageBuffer = await fetch(
	sfov_defects_image_1,
).then(async (res) => await res.arrayBuffer());
export const sfovImage1ImageBuffer = await fetch(sfov_image_1).then(
	async (res) => await res.arrayBuffer(),
);
export const sfovImage2ImageBuffer = await fetch(sfov_image_2).then(
	async (res) => await res.arrayBuffer(),
);
export const sfovThumbnailImageBuffer = await fetch(sfov_thumbnail_image).then(
	async (res) => await res.arrayBuffer(),
);
export const sfovOverlayImage1ImageBuffer = await fetch(
	sfov_overlay_image_1,
).then(async (res) => await res.arrayBuffer());
export const sfovOverlayImage2ImageBuffer = await fetch(
	sfov_overlay_image_2,
).then(async (res) => await res.arrayBuffer());
export const sfovOverlayImageUpdate1ImageBuffer = await fetch(
	sfov_overlay_image_update_1,
).then(async (res) => await res.arrayBuffer());
export const sfovThumbnailClipImageBuffer = await fetch(
	sfov_thumbnail_clip_image,
).then(async (res) => await res.arrayBuffer());
export const CaptureRateThumbnailImageBuffer = await fetch(clippingImage).then(
	async (res) => await res.arrayBuffer(),
);
export const CaptureRateThumbnailImageBuffer2 = await fetch(
	clippingImage2,
).then(async (res) => await res.arrayBuffer());

// スプライトシート画像 (mFOV用)
export const spriteSheet1Buffer = await fetch(sprite_sheet_1).then(
	async (res) => await res.arrayBuffer(),
);
export const spriteSheet2Buffer = await fetch(sprite_sheet_2).then(
	async (res) => await res.arrayBuffer(),
);
export const spriteSheet3Buffer = await fetch(sprite_sheet_3).then(
	async (res) => await res.arrayBuffer(),
);

const createImageBufferLoader = (
	imageUrl: string,
): (() => Promise<ArrayBuffer>) => {
	let imageBufferPromise: Promise<ArrayBuffer> | undefined;
	return () => {
		imageBufferPromise ??= fetch(imageUrl).then(async (response) => {
			if (!response.ok) {
				throw new Error(
					`Failed to load mock image: ${response.status} ${response.statusText}`,
				);
			}
			return await response.arrayBuffer();
		});
		return imageBufferPromise;
	};
};

const loadSfovPotentialImage1 = createImageBufferLoader(sfov_potential_image_1);
const loadSfovIntermediateImage1 = createImageBufferLoader(
	sfov_intermediate_image_1,
);

// サムネイル表示するMFov
const thumbnailDisplayMFov = [
	[
		// Chip(0,0)に設定するMFov
		{
			mfovNo: 1,
			areaNo: 1,
			mfovX: 3140214,
			mfovY: 7698036,
			defectNum: 256347,
		},
		{
			mfovNo: 2,
			areaNo: 1,
			mfovX: 3242214,
			mfovY: 7646036,
			defectNum: 512330,
		},
		{
			mfovNo: 3,
			areaNo: 1,
			mfovX: 3344214,
			mfovY: 7698036,
			defectNum: 0,
		},
	],
	[
		// Chip(-1,0)に設定するMFov
		{
			mfovNo: 4,
			areaNo: 1,
			mfovX: 3140214,
			mfovY: 7698036,
			defectNum: 0,
		},
		{
			mfovNo: 5,
			areaNo: 1,
			mfovX: 3242214,
			mfovY: 7646036,
			defectNum: 256347,
		},
		{
			mfovNo: 6,
			areaNo: 1,
			mfovX: 3344214,
			mfovY: 7698036,
			defectNum: 512330,
		},
	],
	[
		// Chip(1,0)に設定するMFov
		{
			mfovNo: 7,
			areaNo: 1,
			mfovX: 3140214,
			mfovY: 7698036,
			defectNum: 0,
		},
		{
			mfovNo: 8,
			areaNo: 1,
			mfovX: 3242214,
			mfovY: 7646036,
			defectNum: 0,
		},
		{
			mfovNo: 9,
			areaNo: 1,
			mfovX: 3344214,
			mfovY: 7698036,
			defectNum: 256347,
		},
	],
];

let datasetGetCount = 0;
let isDatasetCanceled = false;

export const handlers = [
	// ルートで使用
	// ログイン中ユーザ情報を取得
	http.get("/api/users/me", async (info) => {
		const sessionId = info.cookies.session_id;
		if (sessionId == null || sessionId === "") {
			return await Promise.resolve(
				HttpResponse.json({ detail: "Unauthorized" }, { status: 401 }),
			);
		}
		return await Promise.resolve(
			HttpResponse.json<LoginedUser>({
				loginId: "test1",
				roles: ["All"],
			}),
		);
	}),

	// ----------------------------------------------------
	// ・MB-MMI管理画面 - JobManager - ProgressMonitor で使用
	// ----------------------------------------------------
	// ストレージ状態を返す
	http.get("/api/storage", async (info) => {
		const sessionId = info.cookies.session_id;
		if (sessionId == null || sessionId === "") {
			return await Promise.resolve(
				HttpResponse.json({ detail: "Unauthorized" }, { status: 401 }),
			);
		}
		return await Promise.resolve(
			HttpResponse.json({
				toolData: {
					available: "200TB",
					use: `${getRandomInt(100)}%`,
				},
				result: {
					available: "200TB",
					use: `${getRandomInt(100)}%`,
				},
			}),
		);
	}),

	// 各ジョブの進捗情報を返す
	http.get(
		"/api/jobs",
		async (_info) => await Promise.resolve(HttpResponse.json(jobs)),
	),

	// Cancel Job APIを実行する
	http.post("/api/jobs/:name/cancel", async (info) => {
		const name = info.params.name;
		if (name != null) {
			return await Promise.resolve(HttpResponse.json(undefined));
		}
	}),

	// 各学習ジョブの進捗情報を返す
	http.post(
		"/api/trainings/job/search",
		async (_info) => await Promise.resolve(HttpResponse.json(trainings_job)),
	),

	// 各学習ジョブのCancel Job APIを実行する
	http.post("/api/trainings/:id/cancel", async (info) => {
		const id = info.params.id;
		if (id != null) {
			return await Promise.resolve(HttpResponse.json(undefined));
		}
	}),

	// Result削除ロックAPI
	http.post("/api/results/:name/lock", async (info) => {
		const name = info.params.name as string;
		if (name.indexOf("20221115_174900") >= 0) {
			return await Promise.resolve(
				HttpResponse.json({ error: "not found" }, { status: 404 }),
			);
		}
		lockResultsJobNames.push(name);
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// Result削除アンロックAPI
	http.delete("/api/results/:name/lock", async (info) => {
		const name = info.params.name as string;
		if (name.indexOf("20221116_153000") >= 0) {
			return await Promise.resolve(
				HttpResponse.json({ error: "not found" }, { status: 404 }),
			);
		}
		const index = lockResultsJobNames.indexOf(name);
		if (index !== -1) {
			lockResultsJobNames.splice(index, 1);
		}
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// ToolData削除ロックAPI
	http.post("/api/tool-data/:name/lock", async (info) => {
		const name = info.params.name as string;
		if (name.indexOf("20221115_174900") >= 0) {
			return await Promise.resolve(
				HttpResponse.json({ error: "not found" }, { status: 404 }),
			);
		}
		lockToolDataJobNames.push(name);
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// ToolData削除アンロックAPI
	http.delete("/api/tool-data/:name/lock", async (info) => {
		const name = info.params.name as string;
		if (name.indexOf("20221116_153000") >= 0) {
			return await Promise.resolve(
				HttpResponse.json({ error: "not found" }, { status: 404 }),
			);
		}
		const index = lockToolDataJobNames.indexOf(name);
		if (index !== -1) {
			lockToolDataJobNames.splice(index, 1);
		}
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// 最後のResultが含まれているToolDataリスト取得API
	http.post("/api/delete-queue/last-result-tooldata", async (info) => {
		const names = (await info.request.json()) as string[];
		// 5以上指定されたらToolDataが含まれていることとする
		if (names != null && names.length >= 5) {
			return await Promise.resolve(
				HttpResponse.json(["ToolData-1", "ToolData-2"]),
			);
		}
		return await Promise.resolve(HttpResponse.json([]));
	}),

	// 削除キュー追加API
	http.post("/api/delete-queue", async (info) => {
		const param = (await info.request.json()) as {
			result_names: string[];
			tooldata_names: string[];
		};
		console.log({ param });
		if (param.result_names != null && param.result_names.length > 0) {
			for (const name of param.result_names) {
				deletedResultJobNames.push(name);
			}
		}
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// 各削除ジョブの進捗状況を返す
	http.post("/api/delete-queue/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);

		const filteredResults = delete_job.results
			.slice(start, start + limit)
			.map((item) => {
				// Retry実行した場合の書き換え
				const isNotError = item.name
					? retryDeleteJobNames.includes(item.name)
					: retryDeleteJobNames.includes(item.toolData);
				return {
					...item,
					deleteStatus: isNotError ? "Queued" : item.deleteStatus,
					deleteError: isNotError ? undefined : item.deleteError,
				};
			});
		return await Promise.resolve(
			HttpResponse.json({
				total: delete_job.total,
				results: filteredResults,
			}),
		);
	}),

	// Restore Delete APIを実行する
	http.delete("/api/delete-queue/:name", async (info) => {
		const name = info.params.name as string;
		if (name.startsWith("a")) {
			// ToolDataがない場合の409応答
			return await Promise.resolve(
				HttpResponse.json({ error: "no tooldata" }, { status: 409 }),
			);
		}
		if (name.startsWith("e")) {
			return await Promise.resolve(
				HttpResponse.text("Cannot Restore in running.", { status: 409 }),
			);
		}
		deletedResultJobNames.push(name);
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// 削除キューリトライAPI
	http.post("/api/delete-queue/:name/retry", async (info) => {
		const name = info.params.name as string;
		retryDeleteJobNames.push(name);
		return await Promise.resolve(HttpResponse.json(undefined));
	}),

	// ----------------------------------------------------
	// ・MB-MMI管理画面 - JobManager - JobManagerInfo で使用
	// ----------------------------------------------------
	http.post("/api/results/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);

		const filteredResults = results.results
			.filter((item) => !deletedResultJobNames.includes(item.name))
			.slice(start, start + limit)
			.map((item) => ({
				...item,
				isLocked: lockResultsJobNames.includes(item.name) ? 1 : item.isLocked,
			}));
		return await Promise.resolve(
			HttpResponse.json({
				total: filteredResults.length,
				results: filteredResults,
			}),
		);
	}),

	http.post("/api/tool-data/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);

		// 削除されたものを除く
		const filteredToolData = tooldata.toolData.filter(
			(tool) => !deletedResultJobNames.includes(tool.name),
		);

		const filteredTotal = tooldata.total - deletedResultJobNames.length;

		return await Promise.resolve(
			HttpResponse.json({
				total: filteredTotal,
				toolData: filteredToolData.slice(start, start + limit),
			}),
		);
	}),

	http.post("/api/designs/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);
		return await Promise.resolve(
			HttpResponse.json({
				...design,
				designs: design.designs.slice(start, start + limit),
			}),
		);
	}),

	http.get("/api/nodes", async (_info) => {
		return await Promise.resolve(
			HttpResponse.json({
				...node,
				nodes: node.nodes,
			}),
		);
	}),

	http.post("/api/trainings/models/:training_type/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);

		const training_type = info.params.training_type;

		// filterに設定されているresutName情報を抽出(BulkImport PastSelection用)
		const resultNameFilter = req.filter?.items.filter(
			(f: FilterItem) => f.field === "resultName",
		);
		const resultNameFilterValue = resultNameFilter?.map((f: FilterItem) => {
			if (typeof f.value !== "string") return "";
			return f.value;
		});

		// Model一覧でdeleteされるたび、Model一覧表示の最終行を取り除いたデータを返す
		// type部分だけ書き換えて返す
		const afterDeleteTrainingsRemaining =
			trainingDeleteCount === 0
				? trainings.trainings
				: trainings.trainings.slice(0, -trainingDeleteCount);
		// Filter条件としてresultNameが設定されている場合はresultNameでフィルタする
		const trainingsRemaining =
			resultNameFilter?.[0] == null
				? afterDeleteTrainingsRemaining
				: afterDeleteTrainingsRemaining.filter((item) => {
						if (resultNameFilterValue?.[0] == null) return false;
						return item.resultName === resultNameFilterValue[0];
					});

		//PastSelectionのモデル名取得時にデフォルト件数では足りない可能性があるためlimitを拡張
		return await Promise.resolve(
			HttpResponse.json({
				...trainings,
				trainings: trainingsRemaining
					.slice(start, start + (resultNameFilter != null ? limit : 10000))
					.map((t) => ({ ...t, type: training_type })),
				total: trainingsRemaining.length,
			}),
		);
	}),

	http.get("/api/adc/:adc_name", async (info) => {
		return await Promise.resolve(
			HttpResponse.json({
				...training_params,
				type: "ADC",
				adcName: info.params.adc_name,
			}),
		);
	}),

	http.get("/api/trainings/:training_type/:model_name", async (info) => {
		// モデル名の先頭がmodelならば取得できる
		if (info.params.model_name.indexOf("model") === 0) {
			return await Promise.resolve(
				HttpResponse.json({
					...training_params,
					type: info.params.training_type,
					modelName: info.params.model_name,
				}),
			);
		}
		return await Promise.resolve(
			HttpResponse.json(
				{
					...training_params,
					type: info.params.training_type,
					modelName: info.params.model_name,
				},
				{ status: 404 },
			),
		);
	}),

	http.get(
		"/api/trainings/:training_type/:model_name/selected-sfovs",
		async (_info) => {
			return await Promise.resolve(HttpResponse.json(training_sfovs));
		},
	),

	http.delete("/api/adc/:adc_name", async (info) => {
		const adcName = info.params.adc_name;
		if (adcName == null) {
			return await Promise.resolve(HttpResponse.json({ status: 400 }));
		}
		trainingDeleteCount += 1;
		return await Promise.resolve(
			HttpResponse.json(training_execute, { status: 200 }),
		);
	}),

	http.delete("/api/trainings/:training_type/:model_name", async (info) => {
		const trainingType = info.params.training_type;
		const modelName = info.params.model_name;
		if (trainingType == null || modelName == null) {
			return await Promise.resolve(HttpResponse.json({ status: 400 }));
		}
		trainingDeleteCount += 1;
		return await Promise.resolve(
			HttpResponse.json(training_execute, { status: 200 }),
		);
	}),

	http.post("/api/trainings/:training_type/:model_name", async (_info) => {
		// const req = await info.request.json() as SearchParam
		trainingStartCount++;
		if (trainingStartCount % 2 === 1) {
			return await Promise.resolve(HttpResponse.json(training_execute));
		}
		return await Promise.resolve(
			HttpResponse.json(training_execute, { status: 503 }),
		);
	}),

	http.post(
		"/api/trainings/:training_type/:model_name/segmentation",
		async (_info) => {
			// const req = await info.request.json() as SearchParam
			trainingStartCount++;
			if (trainingStartCount % 2 === 1) {
				return await Promise.resolve(HttpResponse.json(training_execute));
			}
			return await Promise.resolve(
				HttpResponse.json(training_execute, { status: 503 }),
			);
		},
	),

	// ----------------------------------------------------
	// ・MB-MMI管理画面 - JobManager - Recipe で使用
	// ----------------------------------------------------
	http.get(
		"/api/designs",
		async (_info) =>
			await Promise.resolve(
				HttpResponse.json(["Alabama", "Alaska", "Arizona"]),
			),
	),
	// DetectionSetting-model
	http.get(
		"/api/models/d2db",
		async (_info) => await Promise.resolve(HttpResponse.json(modeParam)),
	),
	http.get(
		"/api/models/d2d",
		async (_info) => await Promise.resolve(HttpResponse.json(modeParam)),
	),
	http.get(
		"/api/models/adc",
		async (_info) => await Promise.resolve(HttpResponse.json(modeParam)),
	),
	// learning-prmファイルを取得する
	http.get(
		"/api/models/:model/segmentation-info",
		async (_info) =>
			await Promise.resolve(
				HttpResponse.json({
					numberOfSegments: 20,
					sensitivity: [
						0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3,
						1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0,
					],
				}),
			),
	),
	// Areaリストを取得する
	http.get("/api/results/:name/areas", async (_info) => {
		// Areaの数を1-5のランダムにする
		const limit = getRandomInt(5);
		return await Promise.resolve(
			HttpResponse.json(areaList.slice(0, 1 + limit)),
		);
	}),

	// Common Param
	http.get("/api/results/:name/recipe/common", async (info) => {
		// 名前に応じて4種類の共通パラメータを返す
		switch (info.params.name) {
			case "20221115_181000_yamasaki_Unique001_matching": // Trainable D2DB
				return await Promise.resolve(HttpResponse.json(recipeCommon.params[1]));
			case "20221115_174900_20221102_132814_kaneko_Unique005_matching": // Trainable D2D
				return await Promise.resolve(HttpResponse.json(recipeCommon.params[2]));
			case "20221115_173000_20221102_132814_kaneko_Unique005_matching": // Camera
				return await Promise.resolve(HttpResponse.json(recipeCommon.params[3]));
			case "20221115_170000_20221102_132814_kaneko_Unique005_matching": // D2D
				return await Promise.resolve(HttpResponse.json(recipeCommon.params[5]));
			default: // Matching
				return await Promise.resolve(HttpResponse.json(recipeCommon.params[0]));
		}
	}),

	// rest.get("/api/jobs", (_req, res, ctx) =>
	//   res(
	//     ctx.status(200),
	//     ctx.json([
	//       {
	//         ...jobs[0],
	//         estimatedFinishDate: Math.round(Date.now() / 1000 + 300),
	//       },
	//     ])
	//   )
	// ),

	//   rest.get('/api/results/:name/recipe/common', (_req, res, ctx) =>
	//     res(ctx.status(200), ctx.json(defaultCommon()))
	//   ),

	// api/results/{name}/recipe/modes/{area_no}
	http.get("/api/results/:name/recipe/modes/:areaNo", async (info) => {
		switch (info.params.name) {
			// jobTypeに応じて3種類のモードパラメータを返す
			// Trainable D2DB
			case "20221115_181000_yamasaki_Unique001_matching":
				return await Promise.resolve(HttpResponse.json(recipeMode.params[1]));
			// Trainable D2D
			case "20221115_174900_20221102_132814_kaneko_Unique005_matching":
				return await Promise.resolve(HttpResponse.json(recipeMode.params[2]));
			// Matching
			default:
				return await Promise.resolve(HttpResponse.json(recipeMode.params[0]));
		}
	}),

	// defect-displayリストを取得する。
	http.get("/api/config/defect-display", async (_info) => {
		return await Promise.resolve(HttpResponse.json(defectDisplay));
	}),

	// defect-displayリストを取得する。
	http.put("/api/config/defect-display", async (_info) => {
		return await Promise.resolve(new HttpResponse(undefined));
	}),

	// Re Execute APIを実行する file:///api/results/{name}/re-execute
	http.post("/api/results/:name/re-execute", async (info) => {
		const name = info.params.name;
		if (name != null) {
			// エラーテスト用
			if (typeof name === "string" && name.split("_")[0] === "20221115") {
				await delay(2000);
				return await Promise.resolve(
					HttpResponse.json(reexecute_error, { status: 422 }),
				);
			}
			await delay(2000);
			return await Promise.resolve(HttpResponse.json(undefined));
		}
	}),

	// ----------------------------------------------------
	// ・Configuration - Upload先設定画面 で使用
	// ----------------------------------------------------
	http.get("/api/config/upload", async (_info) => {
		return await Promise.resolve(HttpResponse.json(upload));
	}),
	http.put("/api/config/upload", async (_info) => {
		await delay(2000);
		return await Promise.resolve(new HttpResponse(undefined));
	}),

	// ----------------------------------------------------
	// ・ProgressMonitor/TestRun/IntegratedViewer で使用
	// ----------------------------------------------------
	http.get("/api/tool-data/:toolData/idw", async (info) => {
		const sessionId = info.cookies.session_id;
		if (sessionId == null || sessionId === "") {
			return await Promise.resolve(
				HttpResponse.json({ detail: "Unauthorized" }, { status: 401 }),
			);
		}

		if (info.params.toolData === "tatenaga") {
			return await Promise.resolve(
				// TODO 縦長用のJSONはinspectionArea情報が古いまま
				HttpResponse.json(idw_tatenaga),
			);
		}
		return await Promise.resolve(HttpResponse.json(idw));
	}),

	// -------------------------------------------------------
	// ・ProgressMonitor/IntegratedViewer - sFOVリスト部 で使用
	// -------------------------------------------------------
	http.get("/api/results/:target", async (info) => {
		if (info.params.target === "tatenaga") {
			return await Promise.resolve(HttpResponse.json(record_tatenaga));
		}
		const target = info.params.target;
		if (target != null) {
			return await Promise.resolve(HttpResponse.json(record));
		}
	}),
	// -------------------------------------------------------
	// API No.9 sFOVリスト取得
	// ・ProgressMonitor/IntegratedViewer - sFOVリスト部 で使用
	// -------------------------------------------------------
	http.get("/api/results/:target/fovs", async (info) => {
		// fovリストのupdateを確認する場合はこちらを有効にする
		// actionCount = actionCount + 1
		// if (actionCount % 2 === 0) {
		//   return await Promise.resolve(HttpResponse.json(fov))
		// } else {
		//   return await Promise.resolve(HttpResponse.json(fovUpdate))
		// }
		// Map部のmfovMapを確認する場合はこちらを有効にする
		const url = new URL(info.request.url);
		const filter = url.searchParams.get("filter");
		const sort = url.searchParams.get("sort");
		const start = Number(url.searchParams.get("start") ?? "0");
		const limit = Number(url.searchParams.get("limit") ?? "10000");

		// 不正リクエスト確認用
		// if (limit === 1) {
		// 	return new HttpResponse(null, { status: 400 });
		// }

		return await Promise.resolve(
			HttpResponse.json(fovNoFilteredAndSortedFovs(filter, sort, start, limit)),
		);
	}),

	// ----------------------------------------------------
	//  API No.6 Chip毎の総欠陥数取得
	// ・IntegratedViewer - Map部 で使用
	// ----------------------------------------------------
	http.get("/api/results/:resultName/chips", async (_info) => {
		return await Promise.resolve(HttpResponse.json(chipDefects));
	}),
	http.get("/api/results/:resultName/sfovs", async (_info) => {
		return await Promise.resolve(HttpResponse.json(sfovs));
	}),

	// ----------------------------------------------------
	// API No.2 Chipに含まれるMFovリストを取得
	// ・IntegratedViewer - Map部 で使用
	// ----------------------------------------------------
	http.get(
		"/api/results/:resultName/mfovs/chipx=:chipX;chipy=:chipY",
		async (info) => {
			if (info.params.resultName === "tatenaga") {
				return await Promise.resolve(HttpResponse.json(mfovs_tatenaga));
			}
			const chipX = Number(info.params.chipX);
			const chipY = Number(info.params.chipY);
			const chipXValues = [0, -1, 1];
			const addData =
				chipY === 0 && chipXValues.some((value) => value === chipX);
			let index = 0;
			chipXValues.forEach((value, i) => {
				if (value === chipX) index = i;
			});
			// SFovサムネイルを表示しなくていい場合は const rtnMfov = mfov_1000(※) とすればよい(※表示したいデータ指定)
			// サムネイル表示する場合は、fov.jsonに設定したmfovを紐づくChip番号を指定された場合に応答データに設定する必要がある
			const rtnMfov = addData
				? mfov_1000.concat(thumbnailDisplayMFov[index])
				: mfov_1000;
			return await Promise.resolve(HttpResponse.json(rtnMfov));
		},
	),

	http.post("/api/results/:resultName/re-upload/:index", async (info) => {
		if (info.params.index === "0") {
			await delay(5000);
			return await Promise.resolve(HttpResponse.text(""));
		}
		await delay(5000);
		return await Promise.resolve(
			HttpResponse.text("Cannot mount remote directory"),
		);
	}),

	// ------------------------------------------------------
	// ・IntegratedViewer/TestRun - Map部およびSEM画像部 で使用
	// ------------------------------------------------------
	/** スプライトシート画像取得 (10x10グリッドのmFOV用) */
	http.get("/tool-data/:toolData/:mfovNo-sprite.png", async (info) => {
		if (info.params.toolData === "" || info.params.mfovNo == null) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		// mFovNoに応じて3種類のスプライトシートを返す
		const mfovNo = Number(info.params.mfovNo);
		const spriteBuffer =
			mfovNo % 3 === 1
				? spriteSheet1Buffer
				: mfovNo % 3 === 2
					? spriteSheet2Buffer
					: spriteSheet3Buffer;

		return await Promise.resolve(
			new HttpResponse(spriteBuffer, {
				headers: { "Content-Type": "image/png" },
			}),
		);
	}),

	/** SEMサムネイル画像取得 */
	http.get("/tool-data/:toolData/:mfovNo-:sfovNo-sem.png", async (info) => {
		if (
			info.params.toolData === "" ||
			info.params.mfovNo == null ||
			info.params.sfovNo == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		/** 全部同じ画像を返す版 */
		// 	return await Promise.resolve(
		// 		new HttpResponse(sfovThumbnailImageBuffer, {
		// 			headers: {
		// 				"Content-Length": sfovThumbnailImageBuffer.byteLength.toString(),
		// 				"Content-Type": "image/png",
		// 			},
		// 		}),
		// 	);
		return await Promise.resolve(
			new HttpResponse(
				getSFovThumbnail(
					Number(info.params.mfovNo) - 1,
					Number(info.params.sfovNo) - 1,
				),
				{
					headers: { "Content-Type": "image/png" },
				},
			),
		);
	}),

	http.get("/tool-data/:toolData/:mfovNo-:sfovNo-sem.bmp", async (info) => {
		if (
			info.params.toolData === "" ||
			info.params.mfovNo == null ||
			info.params.sfovNo == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer =
			info.params.mfovNo === "1"
				? sfovImage1ImageBuffer
				: sfovImage2ImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),

	http.get("/results/:resultName/:mfovNo-:sfovNo-ref1.bmp", async (info) => {
		if (
			info.params.resultName === "" ||
			info.params.mfovNo == null ||
			info.params.sfovNo == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer = sfovImage1ImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),
	http.get("/results/:resultName/:mfovNo-:sfovNo-ref2.bmp", async (info) => {
		if (
			info.params.resultName === "" ||
			info.params.mfovNo == null ||
			info.params.sfovNo == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer = sfovImage1ImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),
	http.get("/results/:resultName/:mfovNo-:sfovNo-overlay.png", async (info) => {
		if (
			info.params.resultName === "" ||
			info.params.mfovNo == null ||
			info.params.sfovNo == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer =
			info.params.mfovNo === "1"
				? sfovOverlayImage1ImageBuffer
				: sfovOverlayImage2ImageBuffer;

		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),
	// 画像の表示位置合わせ用オフセットを取得する。
	http.get(
		"/api/results/:resultName/:mfovNo/:sfovNo/:refType/offset",
		async (info) => {
			switch (info.params.refType) {
				// refTypeに応じて2種類のモードパラメータを返す
				case "ref1":
					// エラーにしたい場合はコメントを外す
					// return await Promise.resolve(
					// 	new HttpResponse("not found.", { status: 404 }),
					// );
					return await Promise.resolve(
						HttpResponse.json(reference_offset.params[0]),
					);
				case "ref2":
					return await Promise.resolve(
						HttpResponse.json(reference_offset.params[1]),
					);
			}
		},
	),

	// 画像の表示位置合わせ用オフセットを取得(TestRun用)
	http.get(
		"/api/test-run/:resultName/:testRunId/:refType/offset",
		async (info) => {
			switch (info.params.refType) {
				// refTypeに応じて2種類のモードパラメータを返す(わかりやすくするため通常の逆)
				case "ref1":
					// エラーにしたい場合はコメントを外す
					// return await Promise.resolve(
					// 	new HttpResponse("not found.", { status: 404 }),
					// );
					return await Promise.resolve(
						HttpResponse.json(reference_offset.params[1]),
					);
				case "ref2":
					return await Promise.resolve(
						HttpResponse.json(reference_offset.params[0]),
					);
			}
		},
	),

	// ----------------------------------------------------
	// API No.12 Defectリスト取得
	// ・IntegratedtViewer - List部 Defect表示 で使用
	// ----------------------------------------------------
	http.get("/api/results/:target/defects", async (info) => {
		// defectActionCount = defectActionCount + 1 //切替確認用(コメントを外すことで1回毎にリストが変わる。使用の際は変数宣言のconstをletに変える必要あり)
		const queryParams = new URL(info.request.url).searchParams;
		const filter = queryParams.get("filter");
		// MapDefect選択時のDefect取得用に、 defectId 指定時の応答
		if ((filter?.includes("defectId") ?? false) && filter != null) {
			return await Promise.resolve(
				HttpResponse.json(defectIdFilteredDefects(filter)),
			);
		}
		if (defectActionCount % 2 === 0) {
			return await Promise.resolve(
				HttpResponse.json(abFilteredDefects(3, filter)),
			);
		}
		return await Promise.resolve(
			HttpResponse.json(abFilteredDefects(4, filter)),
		);
	}),

	http.post(
		"/api/datasets/:datasetType/:datasetName/defects/search",
		async (_info) => {
			return await Promise.resolve(HttpResponse.json(datasetDefect));
		},
	),

	// ----------------------------------------------------
	// ・TestRun - Recipe部 areaNo取得用API で使用
	// ・IntegratedViewer -Map部、sFOV viewのsFOV付帯情報表示に使用
	// ----------------------------------------------------
	http.get("/api/results/:resultName/fovs/:mFovNo/:sFovNo", async (info) => {
		const mfovNo = Number(info.params.mFovNo);
		const sfovNo = Number(info.params.sFovNo);
		switch (Number(info.params.sFovNo) % 3) {
			// sFovNoに応じて3種類のfovinfoを返す
			case 1:
				return await Promise.resolve(
					HttpResponse.json({ ...fovinfo[0], mfovNo, sfovNo }),
				);
			case 2:
				return await Promise.resolve(
					HttpResponse.json({ ...fovinfo[1], mfovNo, sfovNo }),
				);
			default:
				return await Promise.resolve(
					HttpResponse.json({ ...fovinfo[2], mfovNo, sfovNo }),
				);
		}
	}),

	// ----------------------------------------------------
	// ・TestRun - Recipe部 IDNo取得用API で使用
	// ----------------------------------------------------
	http.post("/api/test-run/:resultName/:mFovNo-:sFovNo", async (_info) => {
		return await Promise.resolve(HttpResponse.text(idno.idNo));
	}),

	// ----------------------------------------------------
	// ・TestRun - Recipe部 ReTestRun APIを実行する file:///api/test-run/{name}/{id}/submit
	// ----------------------------------------------------
	http.post("/api/test-run/:name/:id/submit", async (info) => {
		const name = info.params.name;
		if (name != null) {
			// エラーテスト用
			if (
				name === "20221114_185551_20221102_132814_kaneko_Unique005_matching"
			) {
				await delay(2000);
				return await Promise.resolve(
					HttpResponse.json(retestrun_error, {
						status: 422,
					}),
				);
			}
			await delay(2000);
			return await Promise.resolve(HttpResponse.json(undefined));
		}
	}),
	// ----------------------------------------------------
	// ・TeatRun - 付帯情報Defect表示部 で使用
	// ----------------------------------------------------
	http.get("/api/test-run/:resultName/:id/defects", async (info) => {
		switch (info.params.id) {
			// TestRunIdに応じて3種類のdefectリストを返す
			case "1":
				return await Promise.resolve(HttpResponse.json(defect[0]));
			case "2":
				return await Promise.resolve(HttpResponse.json(defect[1]));
			case "3":
				return await Promise.resolve(HttpResponse.json(defect[2]));
			default:
				return await Promise.resolve(HttpResponse.json(defect[0]));
		}
	}),
	// ----------------------------------------------------
	// ・TeatRun - 付帯情報DefectInfo表示部 で使用
	// ----------------------------------------------------
	http.get(
		"/api/results/:resultName/fovs/:mFOVNo/:sFOVNo/summary",
		async (_info) => {
			return await Promise.resolve(HttpResponse.json(images_defectInfo));
		},
	),
	http.get("/api/test-run/:resultName/:id/summary", async (_info) => {
		return await Promise.resolve(HttpResponse.json(testrun_defectInfo));
	}),
	// ----------------------------------------------------
	// ・TestRun - SEM画像部 で使用
	// ----------------------------------------------------
	http.get("/test-run/:resultName/:testRunId/potential.png", async (info) => {
		const url = new URL(info.request.url);
		const testRunProcessedCount = url.searchParams.get("p");
		if (
			info.params.resultName === "" ||
			info.params.testRunId === "" ||
			testRunProcessedCount == null
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer = await loadSfovPotentialImage1();
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/png",
				},
			}),
		);
	}),
	http.get(
		"/test-run/:resultName/:testRunId/intermediate.png",
		async (info) => {
			const url = new URL(info.request.url);
			const testRunProcessedCount = url.searchParams.get("p");
			if (
				info.params.resultName === "" ||
				info.params.testRunId === "" ||
				testRunProcessedCount == null
			) {
				return await Promise.resolve(
					new HttpResponse(undefined, { status: 404 }),
				);
			}
			const imageBuffer = await loadSfovIntermediateImage1();
			return await Promise.resolve(
				new HttpResponse(imageBuffer, {
					headers: {
						"Content-Length": imageBuffer.byteLength.toString(),
						"Content-Type": "image/png",
					},
				}),
			);
		},
	),
	http.get("/test-run/:resultName/:testRunId/overlay.png", async (info) => {
		if (info.params.resultName === "" || info.params.testRunId === "") {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const imageBuffer = sfovOverlayImageUpdate1ImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),
	http.get("/test-run/:resultName/:testRunId/defects.bmp", async (info) => {
		if (info.params.resultName === "" || info.params.testRunId === "") {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const bmp = sfov_defects_image_1;
		const imageBuffer = await fetch(bmp).then(
			async (res) => await res.arrayBuffer(),
		);
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),

	http.get("/test-run/:resultName/:testRunId/:name.bmp", async (info) => {
		if (
			info.params.resultName === "" ||
			info.params.testRunId === "" ||
			info.params.name === ""
		) {
			return await Promise.resolve(
				new HttpResponse(undefined, { status: 404 }),
			);
		}
		const url = new URL(info.request.url);
		const p = url.searchParams.get("p");
		const imageBuffer =
			!p && Number(p) % 2 === 0 ? sfovImage1ImageBuffer : sfovImage2ImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/bmp",
				},
			}),
		);
	}),

	// ----------------------------------------------------
	// ・Segmentation - Training Image Noリスト部 で使用
	// ----------------------------------------------------
	http.get("/api/models/:model/segmentation-image-list", async (_info) => {
		return await Promise.resolve(
			HttpResponse.json([
				"001_0001_0000001_001_lbl.png",
				"001_0001_0000001_002_lbl.png",
				"001_0001_0000002_001_lbl.png",
				"001_0001_0000002_002_lbl.png",
				"001_0002_0000001_001_lbl.png",
				"001_0002_0000001_002_lbl.png",
				"002_0001_0000001_001_lbl.png",
				"002_0001_0000001_002_lbl.png",
			]),
		);
	}),

	// ----------------------------------------------------
	// ・Segmentation - 画像表示部 で使用
	// ----------------------------------------------------
	http.get(
		"/models/:models/:resultNo-:areaNo-:mfovNo-:sfovNo-segmentation.png",
		async (info) => {
			if (
				info.params.resultName === "" ||
				info.params.areaNo === "" ||
				info.params.mfovNo == null ||
				info.params.sfovNo == null
			) {
				return await Promise.resolve(
					new HttpResponse(undefined, { status: 404 }),
				);
			}

			const imageBuffer = await fetch(segmentation_image).then(
				async (res) => await res.arrayBuffer(),
			);
			return await Promise.resolve(
				new HttpResponse(imageBuffer, {
					headers: {
						"Content-Length": imageBuffer.byteLength.toString(),
						"Content-Type": "image/png",
					},
				}),
			);
		},
	),

	http.get(
		"/models/:models/:resultNo-:areaNo-:mfovNo-:sfovNo-sem.bmp",
		async (info) => {
			if (
				info.params.resultName === "" ||
				info.params.areaNo === "" ||
				info.params.mfovNo == null ||
				info.params.sfovNo == null
			) {
				return await Promise.resolve(
					new HttpResponse(undefined, { status: 404 }),
				);
			}

			const imageBuffer = await fetch(segmentation_sem_image).then(
				async (res) => await res.arrayBuffer(),
			);
			return await Promise.resolve(
				new HttpResponse(imageBuffer, {
					headers: {
						"Content-Length": imageBuffer.byteLength.toString(),
						"Content-Type": "image/bmp",
					},
				}),
			);
		},
	),
	// ----------------------------------------------------
	// ・ProgressMonitor - sFOVリスト部 で使用
	// ----------------------------------------------------
	http.get("/api/progress-monitor/record/:target", async (info) => {
		const target = info.params.target;
		if (target != null) {
			const idx = getRandomInt(2);
			return await Promise.resolve(
				HttpResponse.json(progressMonitorRecord[idx]),
			);
		}
	}),
	// ----------------------------------------------------
	// ・IntegratedViewer - Map付帯情報のSfovサムネイル画像表示部 で使用
	// ----------------------------------------------------
	http.get("/integrated-viewer/sfov-thumbnail-clip.png", async () => {
		const imageBuffer = sfovThumbnailClipImageBuffer;
		return await Promise.resolve(
			new HttpResponse(imageBuffer, {
				headers: {
					"Content-Length": imageBuffer.byteLength.toString(),
					"Content-Type": "image/png",
				},
			}),
		);
	}),
	// ----------------------------------------------------
	// ・IntegratedViewer - DefectリストのThumbnail List表示 で使用
	// ----------------------------------------------------
	http.get(
		"/api/capture-rate-calculator/clipping-defects-row/:defectNo.png",
		async (info) => {
			const imageBuffer =
				Number(info.params.defectNo) % 2 === 0
					? CaptureRateThumbnailImageBuffer
					: CaptureRateThumbnailImageBuffer2;
			return await Promise.resolve(
				new HttpResponse(imageBuffer, {
					headers: {
						"Content-Length": imageBuffer.byteLength.toString(),
						"Content-Type": "image/png",
					},
				}),
			);
		},
	),
	// ----------------------------------------------------
	// API No.1 範囲指定によるDefect＋検査範囲取得
	// ・統合Viewer - Map部 で使用
	// ---------------------------------------------------
	http.get(
		"/api/results/:resultName/chipX=:chipX;chipY=:chipY;minCoordX=:minCoordX;maxCoordX=:maxCoordX;minCoordY=:minCoordY;maxCoordY=:maxCoordY",
		async (info) => {
			const url = new URL(info.request.url);
			const roundDigit = Number(url.searchParams.get("round_digit"));
			const filter = url.searchParams.get("filter");

			// useMapInfo.ts の定義からコピペ ※モックから参照するためにexportするのは変なのでコピペする
			const MAP_DEFECT_LV2_SCALE = 1_000_000;
			const MAP_DRAW_SFOV_THUMBNAIL = 100_000;
			// フィルタ適用に対応
			// フィルタ条件がJSONの項目にないので適当に数を減らすだけにする
			const defectsGroupJson =
				roundDigit == null || roundDigit <= MAP_DRAW_SFOV_THUMBNAIL
					? groupedDefects_l3
					: roundDigit <= MAP_DEFECT_LV2_SCALE
						? groupedDefects_l2
						: groupedDefects;

			const drawChipIndexList = [
				new Point(-1, 0),
				new Point(0, 0),
				new Point(1, 0),
			];
			const groupedDefectsData: RangedDefectInfo[] = [];

			for (const value of drawChipIndexList) {
				if (value.x >= -1 && value.x <= 1 && value.y === 0) {
					if (filter == null) {
						groupedDefectsData.push({
							indexX: value.x,
							indexY: value.y,
							defects: defectsGroupJson[value.x + 1].defects.map(
								(defect) => ({
									...defect,
									defectClass: 0,
								}),
							),
						});
					} else {
						// フィルタ適用 (defectId を偶数のみに)
						groupedDefectsData.push({
							indexX: value.x,
							indexY: value.y,
							defects: defectsGroupJson[value.x + 1].defects
								.filter((d) => d.defectId % 2 === 0)
								.map((defect) => ({
									...defect,
									defectClass: 0,
								})),
						});
					}
				}
			}
			return await Promise.resolve(HttpResponse.json(groupedDefectsData));
		},
	),
	// ----------------------------------------------------
	// Chip毎のDefect取得API
	// ・統合Viewer - Map部 で使用
	// ---------------------------------------------------
	http.get("/api/results/:resultName/chip-defects", async (info) => {
		const chips = new URL(info.request.url).searchParams.getAll("chips");
		const defects = groupedDefects_l3[getRandomInt(3)].defects.map((defect) => ({
			...defect,
			defectClass: 0,
		}));
		return await Promise.resolve(
			HttpResponse.json(
				chips.map((chip: string) => {
					const [chipX, chipY] = chip.split(",").map(Number);
					return {
						indexX: chipX,
						indexY: chipY,
						defects,
					};
				}),
			),
		);
	}),

	// ----------------------------------------------------
	// ログインAPI
	// ・ログイン画面で使用
	// ---------------------------------------------------
	http.post("/api/auth/login", async (info) => {
		const req = (await info.request.json()) as LoginParam;
		// const loginId = Number(req.loginId)
		const password = req.password;
		// ログイン成功時
		if (password === "password") {
			return await Promise.resolve(
				HttpResponse.json(
					{
						message: "ログインに成功しました。",
						session_id: "sessiontest01234567890123456789012345678901",
					},
					{
						headers: {
							"Set-Cookie":
								"session_id=sessiontest01234567890123456789012345678901; Path=/; SameSite=lax",
						},
					},
				),
			);
		}
		// ログイン失敗時
		return await Promise.resolve(
			HttpResponse.json({ detail: "Unauthorized" }, { status: 401 }),
		);
	}),

	// ----------------------------------------------------
	// ログアウトAPI
	// ・現状、使用箇所なし
	// ---------------------------------------------------
	http.post("/api/auth/logout", async () => {
		return await Promise.resolve(
			HttpResponse.json(
				{
					message: "ログアウトしました。",
				},
				{
					headers: {
						"Set-Cookie": "session_id=; Path=/; SameSite=lax",
					},
				},
			),
		);
	}),

	// ----------------------------------------------------
	// ・BlukImportで使用
	// ----------------------------------------------------
	http.get("/results/:resultName/targets.arrow", async (_info) => {
		// エラー表示確認用にランダムで失敗させる
		if (getRandomInt(2) === 0) {
			return await HttpResponse.json(
				{ message: "allow file non." },
				{ status: 404 },
			);
		}

		const imageNoListData = [1, 2, 3, 5, 6, 8, 11, 13, 16, 17, 91];
		const table = tableFromArrays({ imageNo: imageNoListData });
		const ipcBuffer = tableToIPC(table, "file");
		return await HttpResponse.arrayBuffer(new Uint8Array(ipcBuffer).buffer, {
			headers: {
				"Content-Type": "application/vnd.apache.arrow.file",
			},
			// エラーにしたい場合はコメントを外す
			// status: 503,
		});
	}),
	// ----------------------------------------------------
	// ・BlukImport PastSelectionで使用
	//    Trainingモデルに該当する選択sFOVリスト取得
	// ----------------------------------------------------
	http.get(
		"/results/:result_name/:training_type/:model_name/targets.arrow",
		async (info) => {
			const target = info.params.training_type;
			if (target == null) {
				return new HttpResponse(null, { status: 400 });
			}
			const targetModelName =
				typeof info.params.model_name === "string"
					? info.params.model_name
					: "";

			const imageNoListData: number[] = [];
			//モデル名が、modelname_0001という形を前提に数値取得し、末尾の数値を3で割った余りで選択切替
			const modelNameNo = Number(targetModelName.split("_")[1]);
			if (isNumber(modelNameNo)) {
				imageNoListData.push(1, 2, 3, 5, 6, 8, 11, 13, 16, 24, 91);
			} else {
				switch (modelNameNo % 3) {
					case 0:
						imageNoListData.push(3, 5, 6, 11, 13, 16, 24, 91, 181);
						break;
					case 1:
						imageNoListData.push(1, 2, 3, 5, 6, 8, 11, 13, 16, 24, 91);
						break;
					default: //余りが2の場合
						imageNoListData.push(2, 3, 6, 8, 11, 13, 16, 24, 91);
						break;
				}
			}

			const table = tableFromArrays({ imageNo: imageNoListData });
			const ipcBuffer = tableToIPC(table, "file");
			return await HttpResponse.arrayBuffer(new Uint8Array(ipcBuffer).buffer, {
				headers: {
					"Content-Type": "application/vnd.apache.arrow.file",
				},
			});
		},
	),

	// ----------------------------------------------------
	// ・ ADC-Annotationで使用
	// ----------------------------------------------------
	http.post("/api/adc", async (info) => {
		const req = await info.request.text();
		return HttpResponse.text(req);
	}),

	http.post("/api/adc/datasets/:datasetName", async (info) => {
		// モック: datasetNameまたはmodelNameが"error"ならエラー、それ以外は成功
		const { datasetName } = info.params;
		let body: { name?: string } = {};
		let modelName = "";
		try {
			const parsed = await info.request.json();
			if (parsed && typeof parsed === "object") {
				body = parsed as { name?: string };
			}
		} catch {
			// ボディがない場合は空オブジェクト
		}
		if (body && typeof body === "object" && "name" in body) {
			modelName = body.name ?? "";
		}
		const actualName = Array.isArray(modelName) ? modelName[0] : modelName;
		// "error"でネットワークエラー
		if (
			(typeof modelName === "string" && modelName === "error") ||
			(typeof datasetName === "string" && datasetName === "error")
		) {
			throw new Error("Mock Network Error: saveModelName fail");
		}
		// 既存のmodelNameと同じ場合はエラー
		let isDuplicate = false;
		console.log(modelName);
		try {
			const trainingList = (await import("../mocks/training-list.json"))
				.default;
			if (Array.isArray(trainingList.trainings)) {
				isDuplicate = trainingList.trainings.some(
					(t) => t.modelName === actualName,
				);
			}
		} catch {}
		if (isDuplicate) {
			return HttpResponse.json(
				{ error: `modelName "${actualName}" already exists` },
				{
					status: 409,
				},
			);
		}
		// 新規保存
		savedModelNames.push(actualName);
		return await Promise.resolve(HttpResponse.json({}));
	}),

	// ----------------------------------------------------
	// ADC一覧取得API
	// ---------------------------------------------------
	http.post("/api/adc/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;

		// filterに設定されているstatus情報を抽出(AI Training Management用)
		const statusFilter = req.filter?.items.filter(
			(f: FilterItem) => f.field === "status" && f.operator === "is",
		);
		const statusFilterValue = statusFilter?.map((f: FilterItem) => {
			if (typeof f.value !== "number") return 0;
			return f.value;
		});

		let modelsRemaining = adc_list.models;

		// statusFilterValue が設定されていれば status による絞り込み
		if (statusFilterValue?.[0] != null && statusFilterValue[0] !== 0) {
			const raw = statusFilterValue[0];
			const num = isNumber(raw) ? Number(raw) : Number(String(raw));
			if (!Number.isNaN(num)) {
				modelsRemaining = modelsRemaining.filter((t) => t.status === num);
			}
		}

		return await Promise.resolve(
			HttpResponse.json({
				...adc_list,
				models: modelsRemaining,
				total: modelsRemaining.length,
			}),
		);
	}),
	// ----------------------------------------------------
	// ・AI Training Management画面で使用
	// ----------------------------------------------------

	http.post("/api/datasets/search", async (info) => {
		const req = (await info.request.json()) as SearchParam;
		const start = Number(req.start);
		const limit = Number(req.limit);
		// 削除されたものを除く
		const filteredDatasets = datasets.results.filter(
			(dataset) => !deletedDatasetNames.includes(dataset.datasetName),
		);

		const filteredTotal = datasets.total - deletedDatasetNames.length;

		return await Promise.resolve(
			HttpResponse.json({
				total: filteredTotal,
				results: filteredDatasets.slice(start, start + limit),
			}),
		);
	}),

	http.delete("/api/datasets/:datasetType/:datasetName", async (info) => {
		const datasetName = info.params.datasetName as string;
		deletedDatasetNames.push(datasetName);
		return await Promise.resolve(HttpResponse.json({}));
	}),

	http.post("/api/datasets/:datasetType/:datasetName/copies", async (info) => {
		// name が 'e' で始まる場合はエラーを返す
		let body: unknown = {};
		try {
			body = await info.request.json();
			const param = body as { datasetName: string };
			if (
				typeof param.datasetName === "string" &&
				param.datasetName.startsWith("e")
			) {
				return HttpResponse.json(
					{ error: `dataset(${param.datasetName}) was already exists.` },
					{ status: 409 },
				);
			}
		} catch (_) {
			// ボディ無しは無視
		}

		const datasetId = getRandomInt(100000).toString();
		// progress API用に初期化
		datasetGetCount = 0;
		isDatasetCanceled = false;
		return HttpResponse.json({ datasetId });
	}),

	http.post("/api/datasets", async (info) => {
		// name が 'e' で始まる場合はエラーを返す
		let body: unknown = {};
		try {
			body = await info.request.json();
			const param = body as CreateDatasetParam;
			if (
				typeof param.datasetName === "string" &&
				param.datasetName.startsWith("e")
			) {
				return HttpResponse.json(
					{ error: `dataset(${param.datasetName}) was already exists.` },
					{ status: 409 },
				);
			}
		} catch (_) {
			// ボディ無しは無視
		}

		const datasetId = getRandomInt(100000).toString();
		// progress API用に初期化
		datasetGetCount = 0;
		isDatasetCanceled = false;
		return HttpResponse.json({ datasetId });
	}),

	http.post("/api/datasets/:datasetId/cancel", async () => {
		isDatasetCanceled = true;
		return HttpResponse.json({});
	}),

	http.get("/api/datasets/:datasetId/progress", async () => {
		if (isDatasetCanceled) {
			return HttpResponse.json(
				{ progress: datasetGetCount, status: "CANCELED" },
				{ status: 200 },
			);
		}

		datasetGetCount++;
		if (datasetGetCount < 4) {
			return HttpResponse.json({
				progress: datasetGetCount * 25,
				status: "PROCESSING",
			});
		}
		return HttpResponse.json({ progress: 100, status: "COMPLETED" });
	}),

	// ----------------------------------------------------
	// ・ADC Annotation画面で使用
	// ----------------------------------------------------

	http.put(
		"/api/datasets/:datasetType/:datasetName/categories/by-id",
		async (info) => {
			const datasetName = info.params.datasetName as string;
			const body = (await info.request.json()) as {
				updates: PutCategoriesByIdParam[];
			};
			if (datasetName.startsWith("e")) {
				return HttpResponse.json(
					{ error: `dataset(${datasetName}) was not found.` },
					{ status: 404 },
				);
			}

			const updates = Array.isArray(body?.updates)
				? (body.updates as unknown[])
				: [];
			const totalUpdated = updates.length;

			return HttpResponse.json({ totalUpdated });
		},
	),

	http.post("/api/adc/datasets/:datasetName/run", async (info) => {
		const datasetName = info.params.datasetName as string;

		await new Promise((resolve) => setTimeout(resolve, 10000));

		if (datasetName.startsWith("e")) {
			return HttpResponse.json(
				{ error: `dataset(${datasetName}) was not found.` },
				{ status: 404 },
			);
		}
		return HttpResponse.json();
	}),

	http.post("/api/adc/:adcName/datasets/:datasetName/run", async (info) => {
		const datasetName = info.params.datasetName as string;

		const adcName = info.params.adcName as string;

		await new Promise((resolve) => setTimeout(resolve, 10000));

		if (datasetName.startsWith("e")) {
			return HttpResponse.json(
				{ error: `dataset(${datasetName}) dataset(${adcName}) was not found.` },
				{ status: 404 },
			);
		}
		return HttpResponse.json();
	}),

	http.put(
		"/api/datasets/:datasetType/:datasetName/categories/mapping",
		async (info) => {
			const datasetName = info.params.datasetName as string;
			if (datasetName.startsWith("e")) {
				return HttpResponse.json(
					{ error: `dataset(${datasetName}) was not found.` },
					{ status: 404 },
				);
			}
			return HttpResponse.json({ totalUpdated: 100 });
		},
	),
];

// フィルタ項目 ※ TODO Filterのほうで定義したほうがいいが、影響範囲が広いので後日
interface FilterItem {
	field: string;
	operator: string;
	value: number | string | undefined | (number | string)[];
}
// mFovNoとsFovNoフィルタを適用したFovを返す(sortも対象)
const fovNoFilteredAndSortedFovs = (
	filterString: string | null,
	sorterString: string | null,
	start: number,
	limit: number,
): JsonBodyType => {
	if (filterString == null && sorterString == null) {
		return {
			total: fov.total,
			fovs: fov.fovs.slice(start, start + limit),
		};
	}
	let filterdFovs = fov.fovs;

	if (filterString != null) {
		const filter: Filter = JSON.parse(filterString);
		const indexXFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "indexX",
		);
		const indexYFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "indexY",
		);
		const coordXFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "coordX",
		);
		const coordYFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "coordY",
		);

		const imageidFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "imageid",
		);
		const sfovnoFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "sfovno",
		);
		const mfovnoFilters: FilterItem[] = filter.items.filter(
			(item) => item.field === "mfovno",
		);

		if (
			indexXFilters.length === 0 &&
			indexYFilters.length === 0 &&
			coordXFilters.length === 0 &&
			coordYFilters.length === 0 &&
			sfovnoFilters.length === 0 &&
			mfovnoFilters.length === 0 &&
			imageidFilters.length === 0
		) {
			return fov;
		}

		const isAndOperator = filter.logicOperator === "and";
		// 複数指定で logicOperator が and の場合は該当なし
		if (sfovnoFilters.length > 1 && isAndOperator)
			return { total: 0, fovs: [] };
		if (mfovnoFilters.length > 1 && isAndOperator)
			return { total: 0, fovs: [] };
		if (imageidFilters.length > 1 && isAndOperator)
			return { total: 0, fovs: [] };

		if (
			indexXFilters.length !== 0 &&
			indexYFilters.length !== 0 &&
			coordXFilters.length !== 0 &&
			coordYFilters.length !== 0
		) {
			filterdFovs = fov.fovs.filter((f) => {
				return (
					matchNumFilter(indexXFilters, f.indexX) &&
					matchNumFilter(indexYFilters, f.indexY)
				);
			});
		} else if (sfovnoFilters.length !== 0 || mfovnoFilters.length !== 0) {
			filterdFovs = fov.fovs.filter((f) => {
				if (
					mfovnoFilters.length > 0 &&
					!matchNumFilter(mfovnoFilters, f.mfovno)
				) {
					return false;
				}
				return (
					sfovnoFilters.length === 0 || matchNumFilter(sfovnoFilters, f.sfovno)
				);
			});
		} else {
			filterdFovs = fov.fovs.filter((f) => {
				return (
					imageidFilters.length === 0 ||
					matchAnyNumFilter(imageidFilters, f.imageid)
				);
			});
		}
	}

	if (sorterString != null) {
		// シングルソート、特定のキーのみに対応
		const sorter = JSON.parse(sorterString);
		const sortKey = sorter[0].field;
		if (sorter[0].direction === "asc") {
			switch (sortKey) {
				case "imageid":
					filterdFovs = filterdFovs.sort((a, b) => a.imageid - b.imageid);
					break;
				case "mfovno":
					filterdFovs = filterdFovs.sort((a, b) => a.mfovno - b.mfovno);
					break;
				case "sfovno":
					filterdFovs = filterdFovs.sort((a, b) => a.sfovno - b.sfovno);
					break;
				case "coordX":
					filterdFovs = filterdFovs.sort((a, b) => a.coordX - b.coordX);
					break;
				case "coordY":
					filterdFovs = filterdFovs.sort((a, b) => a.coordY - b.coordY);
					break;
				default:
					break;
			}
		} else {
			switch (sortKey) {
				case "imageid":
					filterdFovs = filterdFovs.sort((a, b) => b.imageid - a.imageid);
					break;
				case "mfovno":
					filterdFovs = filterdFovs.sort((a, b) => b.mfovno - a.mfovno);
					break;
				case "sfovno":
					filterdFovs = filterdFovs.sort((a, b) => b.sfovno - a.sfovno);
					break;
				case "coordX":
					filterdFovs = filterdFovs.sort((a, b) => b.coordX - a.coordX);
					break;
				case "coordY":
					filterdFovs = filterdFovs.sort((a, b) => b.coordY - a.coordY);
					break;
				default:
					break;
			}
		}
	}

	return {
		total: limit > filterdFovs.length ? filterdFovs.length : limit,
		fovs: filterdFovs.slice(0, limit),
	};
};

// abnormalityフィルタを適用したdefectsを返す
const abFilteredDefects = (
	defectIdx: number,
	filterString: string | null,
): JsonBodyType => {
	if (filterString == null) return defect[defectIdx];
	const filter: Filter = JSON.parse(filterString);
	const abFilters: FilterItem[] = filter.items.filter(
		(item) => item.field === "abnormality",
	);
	if (abFilters.length === 0) return defect[defectIdx];
	const isAndOperator = filter.logicOperator === "and";
	// 複数指定で logicOperator が and の場合は該当なし
	if (abFilters.length > 1 && isAndOperator) return { total: 0, defects: [] };
	const filterdDefects = defect[defectIdx].defects.filter((f) => {
		if (abFilters.length > 0 && !matchNumFilter(abFilters, f.abnormality))
			return false;
		return true;
	});
	return {
		total: filterdDefects.length,
		defects: filterdDefects,
	};
};

const defectIdFilteredDefects = (filterStr: string): JsonBodyType => {
	const filter: Filter = JSON.parse(filterStr);
	const defectId = filter.items[0].value;
	const filterdDefects = defect
		.flatMap((d) => d.defects)
		.filter((f) => f.defectId === defectId);
	return {
		total: filterdDefects.length,
		defects: filterdDefects,
	};
};

// 数字用フィルタ判定
const matchNumFilter = (filters: FilterItem[], value: number): boolean => {
	// 複数フィルタの場合は、or として扱う
	return filters.some((f: FilterItem) => {
		if (typeof f.value !== "number") return false;
		switch (f.operator) {
			case "=":
			case "is":
				return value === f.value;
			case "!=":
				return value !== f.value;
			case ">":
				return value > f.value;
			case ">=":
				return value >= f.value;
			case "<":
				return value < f.value;
			case "<=":
				return value <= f.value;
			default:
				return false;
		}
	});
};

// 数字配列用フィルタ判定(isAnyOf のみ)
const matchAnyNumFilter = (filters: FilterItem[], value: number): boolean => {
	return filters.some((f: FilterItem) => {
		if (
			!Array.isArray(f.value) ||
			typeof f.value[0] !== "number" ||
			f.operator !== "isAnyOf"
		) {
			return false;
		}
		return f.value.some((v) => v === value);
	});
};
