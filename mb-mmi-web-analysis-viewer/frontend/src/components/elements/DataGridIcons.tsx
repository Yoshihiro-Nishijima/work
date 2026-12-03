import CancelIcon from "@mui/icons-material/Cancel";
import CheckIcon from "@mui/icons-material/Check";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import IndeterminateCheckBoxIcon from "@mui/icons-material/IndeterminateCheckBox";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SyncIcon from "@mui/icons-material/Sync";
import SyncProblemIcon from "@mui/icons-material/SyncProblem";
import { yellow } from "@mui/material/colors";
import { ModelStatus, ResultStatus } from "~/features/job-manager-info/types";
import type { DeleteProgressStatus } from "~/features/progress-monitor/types";

/** 再実行アイコン(0:不可 1:可) */
export function reExecutedRenderer(
	reExecuted: number | undefined,
): JSX.Element {
	return reExecuted ? <RefreshOutlinedIcon /> : <></>;
}

/** Result状態アイコン(0:成功 1:失敗 2:問題発生 3:キャンセル) */
export function resultStatusRenderer(status: number | undefined): JSX.Element {
	switch (status) {
		case ResultStatus.SUCCESS:
			return <CheckCircleIcon color="success" />;
		case ResultStatus.ERROR:
			return <IndeterminateCheckBoxIcon color="error" />;
		case ResultStatus.WARN:
			return <ReportProblemIcon sx={{ color: yellow[600] }} />;
		case ResultStatus.CANCEL:
			return <CancelIcon sx={{ color: yellow[600] }} />;
		default:
			return <></>;
	}
}

/** TrainableModel状態アイコン(2:成功 3:失敗 4:キャンセル) */
export function modelStatusRenderer(status: number | undefined): JSX.Element {
	switch (status) {
		case ModelStatus.SUCCESS:
			return <CheckCircleIcon color="success" />;
		case ModelStatus.ERROR:
			return <IndeterminateCheckBoxIcon color="error" />;
		case ModelStatus.CANCEL:
			return <CancelIcon sx={{ color: yellow[600] }} />;
		default:
			return <></>;
	}
}

/** DeleteProgress 状態アイコン */
export function deleteStatusRenderer(
	status: DeleteProgressStatus,
): JSX.Element {
	switch (status) {
		case "Running":
			return <SyncIcon />;
		case "Queued":
			return <ScheduleIcon />;
		default:
			return <SyncProblemIcon color="error" />;
	}
}

/** 削除ロック状態アイコン(1以上:ロック中 0:未ロック) */
export function deleteLockRenderer(isLocked: number): JSX.Element {
	return isLocked ? <LockOutlinedIcon /> : <></>;
}

/** boolean型カラムの際に自動適用されるアイコン
 *  singleSelect カラムで true/false を扱う場合などに利用
 */
export const booleanRenderer = (boolValue: boolean): JSX.Element => {
	return boolValue ? (
		<CheckIcon color="success" />
	) : (
		<CloseIcon color="error" />
	);
};
