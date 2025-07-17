import { useState, useEffect } from "react";
import { DesignSystemElement, NonDesignSystemElement, FrameInfo } from "./types";
import "./App.css";

// 미니맵 컴포넌트
interface MinimapProps {
  frameInfo: FrameInfo;
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];
}

function Minimap({ frameInfo, designSystemElements, nonDesignSystemElements }: MinimapProps) {
  const canvasRef = useState<HTMLCanvasElement | null>(null);
  const [canvas, setCanvas] = canvasRef;

  useEffect(() => {
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 캔버스 크기를 프레임 비율에 맞게 동적으로 계산
    const maxWidth = 300;
    const maxHeight = 250;
    const frameRatio = frameInfo.width / frameInfo.height;

    let canvasWidth, canvasHeight;

    if (frameRatio > maxWidth / maxHeight) {
      // 프레임이 더 가로로 긴 경우
      canvasWidth = maxWidth;
      canvasHeight = maxWidth / frameRatio;
    } else {
      // 프레임이 더 세로로 긴 경우
      canvasWidth = maxHeight * frameRatio;
      canvasHeight = maxHeight;
    }

    // 캔버스 크기 설정
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // 캔버스 초기화
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 배경 (회색)
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 프레임 테두리
    ctx.strokeStyle = "#ddd";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);

    // 스케일 계산
    const scaleX = canvasWidth / frameInfo.width;
    const scaleY = canvasHeight / frameInfo.height;

    // 요소를 그리는 함수
    const drawElement = (
      element: DesignSystemElement | NonDesignSystemElement,
      isDesignSystem: boolean
    ) => {
      // 이미 베이스 프레임 기준으로 계산된 상대 좌표 사용
      const relativeX = element.x;
      const relativeY = element.y;

      // 캔버스 좌표로 변환
      const canvasX = relativeX * scaleX;
      const canvasY = relativeY * scaleY;
      const canvasElementWidth = element.width * scaleX;
      const canvasElementHeight = element.height * scaleY;

      // 프레임 영역 내에 있는 요소만 그리기
      if (
        relativeX >= 0 &&
        relativeY >= 0 &&
        relativeX < frameInfo.width &&
        relativeY < frameInfo.height
      ) {
        // 색상 결정
        if (isDesignSystem) {
          ctx.fillStyle = "#0066cc"; // 디자인 시스템: 파란색
        } else {
          const nonDesignElement = element as NonDesignSystemElement;
          if (nonDesignElement.isFrame) {
            if (nonDesignElement.isTopLevelFrame) {
              ctx.fillStyle = "#f0f0f5"; // 최상위 프레임: 밝은 회색
            } else {
              ctx.fillStyle = "#cdced6"; // 하위 프레임: 중간 회색
            }
          } else {
            ctx.fillStyle = "#8c8f9f"; // 비디자인 시스템 일반 요소: 진한 회색
          }
        }

        ctx.fillRect(canvasX, canvasY, canvasElementWidth, canvasElementHeight);
      }
    };

    // 비디자인 시스템 요소들 먼저 그리기
    nonDesignSystemElements.forEach((element) => {
      drawElement(element, false);
    });

    // 디자인 시스템 요소들 나중에 그리기 (위에 표시되도록)
    designSystemElements.forEach((element) => {
      drawElement(element, true);
    });
  }, [canvas, frameInfo, designSystemElements, nonDesignSystemElements]);

  return (
    <div className="minimap-container">
      <h3>시각적 커버리지 맵</h3>
      <canvas ref={setCanvas} className="minimap-canvas" />
      <div className="minimap-legend">
        <div className="minimap-legend-item">
          <span className="minimap-legend-color design-system"></span>
          <span>디자인 시스템</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color top-level-frame"></span>
          <span>최상위 프레임</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color sub-frame"></span>
          <span>하위 프레임</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color non-design-element"></span>
          <span>일반 요소</span>
        </div>
      </div>
    </div>
  );
}

interface CoverageData {
  totalArea: number;
  designSystemArea: number;
  coverage: number;
  designSystemNodeCount: number;
  nonDesignSystemNodeCount: number;
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];
  frameInfo: FrameInfo;
}

function App() {
  const [coverageData, setCoverageData] = useState<CoverageData | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isHighlighted, setIsHighlighted] = useState(false);

  useEffect(() => {
    // Figma 플러그인 메시지 리스너
    const handleMessage = (event: MessageEvent) => {
      const { type, data, message } = event.data.pluginMessage;

      switch (type) {
        case "coverage-result":
          setCoverageData(data);
          setIsCalculating(false);
          setError(null);
          break;
        case "error":
          setError(message);
          setIsCalculating(false);
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const handleCalculateCoverage = () => {
    setIsCalculating(true);
    setError(null);
    parent.postMessage(
      {
        pluginMessage: { type: "calculate-coverage" },
      },
      "*"
    );
  };

  const handleToggleHighlight = () => {
    if (isHighlighted) {
      parent.postMessage(
        {
          pluginMessage: { type: "remove-highlight" },
        },
        "*"
      );
    } else {
      parent.postMessage(
        {
          pluginMessage: { type: "highlight-nodes" },
        },
        "*"
      );
    }
    setIsHighlighted(!isHighlighted);
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString("ko-KR");
  };

  return (
    <div className="app">
      <header className="header">
        <h1>디자인 시스템 커버리지</h1>
        <p className="subtitle">💙로 시작하는 컴포넌트들의 영역 비율을 계산합니다</p>
      </header>

      <div className="content">
        <div className="controls">
          <button
            onClick={handleCalculateCoverage}
            disabled={isCalculating}
            className="calculate-button"
          >
            {isCalculating ? "계산 중..." : "커버리지 계산"}
          </button>

          {coverageData && (
            <button onClick={handleToggleHighlight} className="highlight-button">
              {isHighlighted ? "하이라이트 제거" : "영역 표시"}
            </button>
          )}
        </div>

        {error && (
          <div className="error">
            <p>{error}</p>
          </div>
        )}

        {coverageData && (
          <div className="results">
            <div className="coverage-summary">
              <div className="coverage-percentage">
                <span className="percentage-value">{coverageData.coverage.toFixed(1)}%</span>
                <span className="percentage-label">커버리지</span>
              </div>

              <div className="coverage-bar">
                <div className="coverage-fill" style={{ width: `${coverageData.coverage}%` }} />
              </div>
            </div>

            <div className="details">
              <div className="detail-item">
                <span className="detail-label">전체 영역</span>
                <span className="detail-value">
                  {formatNumber(Math.round(coverageData.totalArea))} px²
                </span>
              </div>

              <div className="detail-item">
                <span className="detail-label">디자인 시스템 영역</span>
                <span className="detail-value">
                  {formatNumber(Math.round(coverageData.designSystemArea))} px²
                </span>
              </div>

              <div className="detail-item">
                <span className="detail-label">디자인 시스템 요소 수</span>
                <span className="detail-value">{coverageData.designSystemNodeCount}개</span>
              </div>

              <div className="detail-item">
                <span className="detail-label">일반 요소 수</span>
                <span className="detail-value">{coverageData.nonDesignSystemNodeCount}개</span>
              </div>
            </div>

            <div className="legend">
              <div className="legend-item">
                <div className="legend-color design-system"></div>
                <span>디자인 시스템 요소 (💙)</span>
              </div>
              <div className="legend-item">
                <div className="legend-color non-design-system"></div>
                <span>일반 요소</span>
              </div>
            </div>

            {/* 미니맵 추가 */}
            <Minimap
              frameInfo={coverageData.frameInfo}
              designSystemElements={coverageData.designSystemElements}
              nonDesignSystemElements={coverageData.nonDesignSystemElements}
            />
          </div>
        )}

        {!coverageData && !error && !isCalculating && (
          <div className="instructions">
            <h3>사용 방법</h3>
            <ol>
              <li>분석하고 싶은 프레임을 선택하세요</li>
              <li>'커버리지 계산' 버튼을 클릭하세요</li>
              <li>결과를 확인하고 '영역 표시' 버튼으로 시각화하세요</li>
            </ol>

            <div className="info">
              <p>
                <strong>💙</strong>로 시작하는 컴포넌트 이름은 디자인 시스템 요소로 간주되며, 해당
                요소와 모든 하위 요소들이 디자인 시스템 영역으로 계산됩니다.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
