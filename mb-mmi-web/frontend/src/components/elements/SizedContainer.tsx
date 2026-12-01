import { Box } from "@mui/material";
import { useLayoutEffect, useRef, useState } from "react";

interface SizedContainerProps {
	children: React.ReactNode;
	minHeight?: number;
	className?: string;
}

/**
 * DataGrid 親要素の初期 width が 0 の場合に警告が出る問題を回避するためのコンテナ。
 * 初期描画時に offsetWidth が 0 なら ResizeObserver で幅 > 0 になるまで待機し、その後 children を描画する。
 * 初期描画時にAllotment内で表示するDataGridには必須。
 */
export const SizedContainer = ({
	children,
	minHeight = 100,
	className,
}: SizedContainerProps): JSX.Element => {
	const ref = useRef<HTMLDivElement | null>(null);
	const [ready, setReady] = useState(false);

	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (el.offsetWidth > 0) {
			setReady(true);
			return;
		}
		const ro = new ResizeObserver((entries) => {
			for (const entry of entries) {
				if (entry.contentRect.width > 0) {
					setReady(true);
					ro.disconnect();
					break;
				}
			}
		});
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	return (
		<Box
			ref={ref}
			className={className}
			sx={{
				width: "100%",
				height: "100%",
				minHeight,
				display: "flex",
				flexDirection: "column",
				minWidth: 0,
			}}
		>
			{ready ? children : null}
		</Box>
	);
};
