import "vitest-canvas-mock";

import { LicenseInfo } from "@mui/x-license-pro";
import { afterAll, vi } from "vitest";
import { MUIX_LICENSE_KEY } from "~/config";
// scrollTo が jsdomに含まれていないためテストが失敗する対策
Object.defineProperty(Element.prototype, "scrollTo", { value: vi.fn() });
// resizeTo(windows.resizeTo)が jsdomに含まれていないためエラーが発生する対策
// (間接的かつ未使用でも対象ファイルを呼んでいるとエラーが出力されるためここでstub定義)
vi.stubGlobal("resizeTo", vi.fn());

// 各テストファイル終了時に自動でモックを原状復帰し、
// 個別 afterAll の重複記述を排除する共通セットアップ。
afterAll(() => {
	vi.restoreAllMocks();
});

// MUI X Pro ライセンスキー (App.tsx を通らないテスト環境向け)
// 既に App 内で設定する実アプリとは独立して、テスト開始時に一度呼び出しておく。
// import.meta.env.VITE_MUIX_LICENSE_KEY が存在しない場合は config 側で 'xxxx' を返すため
// 警告抑制したい場合は .env.test 等で有効キーを提供する。
LicenseInfo.setLicenseKey(MUIX_LICENSE_KEY);
