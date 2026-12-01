import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SFovMap } from "~/features/map/components/SFovMap";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useResultName from "~/features/misc/hooks/useResultName";
import type { ResultsRecord } from "~/features/misc/types";
import * as useSFovView from "~/features/s-fov-image/hooks/useSFovView";

const resultsRecord: ResultsRecord = {
	toolData: "toolData",
	class: "",
	defectCount: 0,
	defectDensity: 0,
};

const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const useSFovViewSpy = vi.spyOn(useSFovView, "useSFovView");

// マウス操作観点は、useRef設定が必要なためskip
describe("SFovMap Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("mapAreaHeight>0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 250;
		const sFovSize = { width: 400, height: 800 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale: 1,
			position: { top: 0, left: 0 },
			containerSize: { width: 800, height: 600 },
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		const { container } = render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: mapAreaHeight > 0 なので、条件式の1番目が真となり mapAreaHeight が使われる
		const expectedHeight = mapAreaHeight;
		const outerDiv = container.firstChild as HTMLDivElement;
		expect(outerDiv.style.height).toBe(`${expectedHeight}px`);
	});

	test("mapAreaHeight=0かつsFovSize.height=0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 0;
		const sFovSize = { width: 100, height: 0 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale: 1,
			position: { top: 0, left: 0 },
			containerSize: { width: 800, height: 600 },
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		const { container } = render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: sFovSize.height=0なので、条件式の2番目が真となり mapAreaHeight が使われる
		const expectedHeight = mapAreaHeight;
		const outerDiv = container.firstChild as HTMLDivElement;
		expect(outerDiv.style.height).toBe(`${expectedHeight}px`);
	});

	test("mapAreaHeight=0かつsFovSize.width=0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 0;
		const sFovSize = { width: 0, height: 100 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale: 1,
			position: { top: 0, left: 0 },
			containerSize: { width: 800, height: 600 },
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		const { container } = render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: sFovSize.width=0なので、条件式の3番目が真となり mapAreaHeight が使われる
		const expectedHeight = mapAreaHeight;
		const outerDiv = container.firstChild as HTMLDivElement;
		expect(outerDiv.style.height).toBe(`${expectedHeight}px`);
	});

	test("mapAreaHeight=0かつsFovSizeが正の値の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 0;
		const sFovSize = { width: 400, height: 800 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale: 1,
			position: { top: 0, left: 0 },
			containerSize: { width: 800, height: 600 },
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		const { container } = render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: 計算パスが実行され、sFovSize.height * (mapAreaWidth / sFovSize.width) が使われる
		const expectedHeight = sFovSize.height * (mapAreaWidth / sFovSize.width);
		const outerDiv = container.firstChild as HTMLDivElement;
		expect(outerDiv.style.height).toBe(`${expectedHeight}px`);
	});

	test("sFovSize.width>0かつsFovSize.height>0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position: { top: 0, left: 0 },
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: scaleRatioとframeサイズを変数で計算
		const scaleRatioW = mapAreaWidth / sFovSize.width;
		const scaleRatioH = mapAreaHeight / sFovSize.height;
		const frameScale = Math.min(scaleRatioH, scaleRatioW);
		const expectedFrameWidth =
			Math.min(containerSize.width / scale, sFovSize.width) * frameScale;
		const expectedFrameHeight =
			Math.min(containerSize.height / scale, sFovSize.height) * frameScale;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.width).toBe(`${expectedFrameWidth}px`);
		expect(frame.style.height).toBe(`${expectedFrameHeight}px`);
	});

	test("sFovSize.width=0かつsFovSize.height=0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 0, height: 0 };
		const scale = 1;
		const containerSize = { width: 800, height: 600 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position: { top: 0, left: 0 },
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: scaleRatioとframeサイズを変数で計算
		const scaleRatioW = sFovSize.width > 0 ? mapAreaWidth / sFovSize.width : 1;
		const scaleRatioH =
			sFovSize.height > 0 ? mapAreaHeight / sFovSize.height : 1;
		const frameScale = Math.min(scaleRatioH, scaleRatioW);
		const expectedFrameWidth =
			Math.min(containerSize.width / scale, sFovSize.width) * frameScale;
		const expectedFrameHeight =
			Math.min(containerSize.height / scale, sFovSize.height) * frameScale;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.width).toBe(`${expectedFrameWidth}px`);
		expect(frame.style.height).toBe(`${expectedFrameHeight}px`);
	});

	test("position.top===0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 200 };
		const scale = 1;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 0, left: 0 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: position.top === 0 かつ含まれているので frameTop = 0
		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.top).toBe("0px");
	});

	test("position.top<0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const position = { top: -200, left: 0 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameTop = (-position.top / scale) * scaleRatioH
		const calcedHeight = mapAreaHeight;
		const scaleRatioH = calcedHeight / sFovSize.height;
		const expectedFrameTop = (-position.top / scale) * scaleRatioH;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.top).toBe(`${expectedFrameTop}px`);
	});

	test("position.top + sFovSize.height * scale > containerSize.heightの場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 100, left: 0 }; // 100 + 400*2 = 900 > 600

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameTop = (-position.top / scale) * scaleRatioH
		const calcedHeight = mapAreaHeight;
		const scaleRatioH = calcedHeight / sFovSize.height;
		const expectedFrameTop = (-position.top / scale) * scaleRatioH;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.top).toBe(`${expectedFrameTop}px`);
	});

	test("0 < position.top かつ position.top + sFovSize.height * scale <= containerSize.heightの場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 200 };
		const scale = 1;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 100, left: 0 }; // 100 + 200*1 = 300 <= 600

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameTop = 0
		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.top).toBe("0px");
	});

	test("position.left===0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 400, height: 400 };
		const scale = 1;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 0, left: 0 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: position.left === 0 かつ含まれているので frameLeft = 0
		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.left).toBe("0px");
	});

	test("position.left<0の場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 0, left: -400 };

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameLeft = (-position.left / scale) * scaleRatioW
		const scaleRatioW = mapAreaWidth / sFovSize.width;
		const expectedFrameLeft = (-position.left / scale) * scaleRatioW;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.left).toBe(`${expectedFrameLeft}px`);
	});

	test("position.left + sFovSize.width * scale > containerSize.widthの場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 0, left: 100 }; // 100 + 600*2 = 1300 > 800

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameLeft = (-position.left / scale) * scaleRatioW
		const scaleRatioW = mapAreaWidth / sFovSize.width;
		const expectedFrameLeft = (-position.left / scale) * scaleRatioW;

		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.left).toBe(`${expectedFrameLeft}px`);
	});

	test("0 < position.left かつ position.left + sFovSize.width * scale <= containerSize.widthの場合", () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 400, height: 400 };
		const scale = 1;
		const containerSize = { width: 800, height: 600 };
		const position = { top: 0, left: 100 }; // 100 + 400*1 = 500 <= 800

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position,
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: vi.fn(),
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert: frameLeft = 0
		const frame = screen.getByTestId("map-frame");
		expect(frame).toBeDefined();
		expect(frame.style.left).toBe("0px");
	});

	test("resultsRecord.toolDataが空文字の場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord: {
				...resultsRecord,
				toolData: "",
			},
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});

		// Arrange
		render(<SFovMap mapAreaWidth={169} mapAreaHeight={0} />);

		// Assert: フックが呼ばれ、img 要素は存在するが src は設定されていない
		expect(useResultsRecordSpy).toBeCalled();
		expect(useMfovnoForSEMImageSpy).toBeCalled();
		expect(useSfovnoForSEMImageSpy).toBeCalled();
		const img = screen.getByAltText("image not found");
		expect(img).toBeDefined();
		expect(img.getAttribute("src")).toBeNull();
	});

	test("mfovnoForSEMImageが未設定の場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});

		// mfovno が undefined のケース
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		} as unknown as ReturnType<
			typeof useMfovnoForSEMImage.useMfovnoForSEMImage
		>);
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});

		// Arrange
		const { container: container2 } = render(
			<SFovMap mapAreaWidth={169} mapAreaHeight={0} />,
		);

		// Assert: img は存在するが src は設定されていない
		const img = within(container2).getByAltText("image not found");
		expect(img).toBeDefined();
		expect(img.getAttribute("src")).toBeNull();
	});

	test("sfovnoForSEMImageが未設定の場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});

		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});

		// sfovno が undefined のケース
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: undefined,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		} as unknown as ReturnType<
			typeof useSfovnoForSEMImage.useSfovnoForSEMImage
		>);

		// Arrange
		const { container: container3 } = render(
			<SFovMap mapAreaWidth={169} mapAreaHeight={0} />,
		);

		// Assert: img は存在するが src は設定されていない
		const img = within(container3).getByAltText("image not found");
		expect(img).toBeDefined();
		expect(img.getAttribute("src")).toBeNull();
	});

	test("mfovnoForSEMImageが0の場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		// mfovno が 0 のケース（境界値）
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 0,
			setMfovnoForSEMImage: vi.fn(),
		} as unknown as ReturnType<
			typeof useMfovnoForSEMImage.useMfovnoForSEMImage
		>);
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});

		// Arrange
		const { container: container4 } = render(
			<SFovMap mapAreaWidth={169} mapAreaHeight={0} />,
		);

		// Assert: img は存在するが src は設定されていない
		const img0 = within(container4).getByAltText("image not found");
		expect(img0).toBeDefined();
		expect(img0.getAttribute("src")).toBeNull();
	});

	test("sfovnoForSEMImageが0の場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		// sfovno が 0 のケース（境界値）
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 0,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		} as unknown as ReturnType<
			typeof useSfovnoForSEMImage.useSfovnoForSEMImage
		>);

		// Arrange
		const { container: container5 } = render(
			<SFovMap mapAreaWidth={169} mapAreaHeight={0} />,
		);

		// Assert: img は存在するが src は設定されていない
		const img0 = within(container5).getByAltText("image not found");
		expect(img0).toBeDefined();
		expect(img0.getAttribute("src")).toBeNull();
	});

	test("resultsRecord.toolDataが空文字でないかつmfovno/sfovnoがある場合", () => {
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 2,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 3,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});

		// Arrange
		const { container: container1 } = render(
			<SFovMap mapAreaWidth={169} mapAreaHeight={0} />,
		);

		// Assert:
		const img = within(container1).getByAltText(
			"image not found",
		) as HTMLImageElement;
		expect(img).toBeDefined();
		expect(img.getAttribute("src")).toContain("tool-data/toolData/2-3-sem.bmp");
	});

	test("handleClickOnMapでフレーム以外をクリックした場合", async () => {
		// Arrange
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const setPositionMock = vi.fn();

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position: { top: 0, left: 0 },
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: setPositionMock,
		});

		// Act
		const { container } = render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// マップ領域を取得
		const mapDiv = container.querySelector(
			'div[style*="position: absolute"]',
		) as HTMLElement;

		// getBoundingClientRect をモック
		const mockRect = {
			left: 0,
			top: 0,
			right: mapAreaWidth,
			bottom: mapAreaHeight,
			width: mapAreaWidth,
			height: mapAreaHeight,
			x: 0,
			y: 0,
			toJSON: () => {},
		};
		vi.spyOn(mapDiv, "getBoundingClientRect").mockReturnValue(
			mockRect as DOMRect,
		);

		// マップの特定位置をクリック（例: x=150, y=100）
		const clickX = 150;
		const clickY = 100;
		fireEvent.click(mapDiv, {
			clientX: clickX,
			clientY: clickY,
		});

		// Assert: 期待される値を計算
		const scaleRatioW = mapAreaWidth / sFovSize.width;
		const scaleRatioH = mapAreaHeight / sFovSize.height;
		const clickMiniMapX = clickX - mockRect.left;
		const clickMiniMapY = clickY - mockRect.top;
		const targetContentX = clickMiniMapX / scaleRatioW;
		const targetContentY = clickMiniMapY / scaleRatioH;
		const expectedLeft = containerSize.width / 2 - targetContentX * scale;
		const expectedTop = containerSize.height / 2 - targetContentY * scale;

		expect(setPositionMock).toHaveBeenCalledWith({
			left: expectedLeft,
			top: expectedTop,
		});
	});

	test("handleClickOnMapでフレームをクリックした場合", async () => {
		// Arrange
		const user = userEvent.setup();
		const mapAreaWidth = 300;
		const mapAreaHeight = 200;
		const sFovSize = { width: 600, height: 400 };
		const scale = 2;
		const containerSize = { width: 800, height: 600 };
		const setPositionMock = vi.fn();

		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 1,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSfovnoForSEMImageSpy.mockReturnValue({
			sfovnoForSEMImage: 1,
			setSfovnoForSEMImage: vi.fn(),
			initSFovViewSEMImageInfo: vi.fn(),
		});
		useSFovViewSpy.mockReturnValue({
			scale,
			position: { top: 0, left: 0 },
			containerSize,
			sFovSize,
			setContainerRef: vi.fn(),
			setContainerSize: vi.fn(),
			setSFovSize: vi.fn(),
			updateScaleAndPosition: vi.fn(),
			setPosition: setPositionMock,
		});

		// Act
		render(
			<SFovMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// フレームをクリック
		const frame = screen.getByTestId("map-frame");
		await user.click(frame);

		// Assert: setPositionが呼ばれていないことを確認
		expect(setPositionMock).not.toHaveBeenCalled();
	});
});
