import { clamp } from "./numUtils";

/**
 * 日時表示フォーマッタ
 * @param epochTime epoch time
 * @returns YYYY-MM-DD HH:MM:SS 形式の日時文字列
 */
export function toLocalDateStr(
	epochTime: number | undefined,
	dateTimeSeparator = " ",
): string {
	if (epochTime == null) return "";
	if (epochTime < 0 || !Number.isInteger(epochTime)) {
		return "0000-00-00 00:00:00";
	}
	// ミリ秒で指定されていない場合があるので調整する
	const date = new Date(
		epochTime < 1_000_000_000_000 ? epochTime * 1000 : epochTime,
	);
	return `${date
		.toLocaleDateString("ja-JP", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
		})
		.replaceAll("/", "-")}${dateTimeSeparator}${date.toLocaleTimeString(
		"ja-JP",
		{
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
		},
	)}`;
}

/**
 * 秒数フォーマッタ
 * @param totalSeconds 秒数
 * @returns HH:MM:SS 形式の時間文字列
 */
export function toTimeStr(totalSeconds: number | null | undefined): string {
	if (totalSeconds == null) return "";
	if (totalSeconds < 0 || !Number.isInteger(totalSeconds)) {
		return "--:--:--";
	}
	const hours = Math.floor(totalSeconds / 3600)
		.toString()
		.padStart(2, "0");
	const minutes = (Math.floor(totalSeconds / 60) % 60)
		.toString()
		.padStart(2, "0");
	const seconds = (totalSeconds % 60).toString().padStart(2, "0");
	return `${hours}:${minutes}:${seconds}`;
}

/**
 * HH:MM:SS形式の文字列を秒数に変換
 * @param timeStr HH:MM:SS形式の文字列
 * @returns 秒数
 */
export const toSeconds = (timeStr: string): number | null => {
	const parts = timeStr.split(":");
	if (parts.length !== 3) return null;

	const [hours, minutes, seconds] = parts.map(Number);
	if (
		Number.isNaN(hours) ||
		Number.isNaN(minutes) ||
		Number.isNaN(seconds) ||
		hours < 0 ||
		minutes < 0 ||
		minutes >= 60 ||
		seconds < 0 ||
		seconds >= 60
	) {
		return null;
	}

	return hours * 3600 + minutes * 60 + seconds;
};

const numFormatter = new Intl.NumberFormat("ja-JP");
/**
 * 数値を3桁区切り文字列に変換
 * @param value 数値
 * @returns 3桁区切り付き数字文字列
 */
export const toNumStr = (value: number): string => numFormatter.format(value);

const UNITS = ["KB", "MB", "GB", "TB"];
/**
 * バイト数を単位付き文字列に変換（最小単位はKB）
 * @param value バイト数
 * @returns 単位付きサイズ文字列
 */
export const toSizeStr = (value: number): string => {
	if (!Number.isFinite(value) || value < 0) return "0KB";
	if (value === 0) return "0KB";

	// 最小単位をKBとするため、最初からKB単位に変換
	const kb = value / 1024;
	const maxIdx = UNITS.length - 1;
	// kb が 1 未満でも指数計算しないよう Math.max を使用
	const rawIdx = Math.floor(Math.log(Math.max(kb, 1)) / Math.log(1024));
	const idx = clamp(rawIdx, 0, maxIdx);
	const scaled = kb / 1024 ** idx;

	const formatted =
		scaled >= 100
			? String(Math.floor(scaled))
			: scaled >= 10
				? scaled.toFixed(1)
				: scaled.toFixed(2);

	return `${formatted}${UNITS[idx]}`;
};
