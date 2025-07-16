import { useState, useEffect } from "react";
import { DesignSystemElement, NonDesignSystemElement } from "./types";
import "./App.css";

interface CoverageData {
  totalArea: number;
  designSystemArea: number;
  coverage: number;
  designSystemNodeCount: number;
  nonDesignSystemNodeCount: number;
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];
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

            {/* 디자인 시스템 요소 목록 */}
            {coverageData.designSystemElements && coverageData.designSystemElements.length > 0 && (
              <div className="element-details">
                <h3>디자인 시스템 요소 목록</h3>
                <div className="element-list">
                  {coverageData.designSystemElements.map((element) => (
                    <div key={element.id} className="element-item">
                      <div className="element-name">{element.name}</div>
                      <div className="element-info">
                        <span>
                          {Math.round(element.width)}×{Math.round(element.height)}
                        </span>
                        <span>{formatNumber(Math.round(element.area))} px²</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 비디자인 시스템 요소 목록 */}
            {coverageData.nonDesignSystemElements &&
              coverageData.nonDesignSystemElements.length > 0 && (
                <div className="element-details">
                  <h3>일반 요소 목록</h3>
                  <div className="element-list">
                    {coverageData.nonDesignSystemElements.map((element) => (
                      <div key={element.id} className="element-item">
                        <div className="element-name">{element.name}</div>
                        <div className="element-info">
                          <span>
                            {Math.round(element.width)}×{Math.round(element.height)}
                          </span>
                          <span>{formatNumber(Math.round(element.area))} px²</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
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
