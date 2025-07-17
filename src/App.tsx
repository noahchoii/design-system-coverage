import { useState, useEffect } from "react";
import { DesignSystemElement, NonDesignSystemElement, FrameInfo } from "./types";
import { Minimap } from "./components/minimap";
import "./global.css";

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
    <div className="p-5 min-h-screen">
      <header className="text-center mb-8">
        <h1 className="text-2xl font-semibold mb-2 text-gray-900">디자인 시스템 커버리지</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          Vapor 디자인 시스템 컴포넌트들의 커버리지 비율을 계산합니다
        </p>
      </header>

      <div className="max-w-sm mx-auto">
        <div className="flex gap-3 mb-6">
          <button
            onClick={handleCalculateCoverage}
            disabled={isCalculating}
            className="flex-1 bg-blue-600 text-white border-none py-3 px-5 rounded-md text-sm font-medium cursor-pointer transition-colors hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isCalculating ? "계산 중..." : "커버리지 계산"}
          </button>

          {coverageData && (
            <button
              onClick={handleToggleHighlight}
              className="bg-green-600 text-white border-none py-3 px-4 rounded-md text-sm font-medium cursor-pointer transition-colors hover:bg-green-700 whitespace-nowrap"
            >
              {isHighlighted ? "하이라이트 제거" : "영역 표시"}
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-100 text-red-800 p-3 rounded-md mb-5 border border-red-200">
            <p className="m-0 text-sm">{error}</p>
          </div>
        )}

        {coverageData && (
          <div className="bg-white rounded-lg p-5 shadow-sm">
            <div className="text-center mb-6">
              <div className="flex flex-col items-center mb-4">
                <span className="text-4xl font-bold text-blue-600 leading-none">
                  {coverageData.coverage.toFixed(1)}%
                </span>
                <span className="text-sm text-gray-600 mt-1">커버리지</span>
              </div>

              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full coverage-fill"
                  style={{ width: `${coverageData.coverage}%` }}
                />
              </div>
            </div>

            <div className="border-t border-gray-200 pt-5 mb-5">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">전체 영역</span>
                <span className="text-sm font-semibold text-gray-900">
                  {formatNumber(Math.round(coverageData.totalArea))} px²
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">디자인 시스템 영역</span>
                <span className="text-sm font-semibold text-gray-900">
                  {formatNumber(Math.round(coverageData.designSystemArea))} px²
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-sm text-gray-600">디자인 시스템 요소 수</span>
                <span className="text-sm font-semibold text-gray-900">
                  {coverageData.designSystemNodeCount}개
                </span>
              </div>

              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-gray-600">일반 요소 수</span>
                <span className="text-sm font-semibold text-gray-900">
                  {coverageData.nonDesignSystemNodeCount}개
                </span>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-4 mb-4">
              <div className="flex items-center mb-2 text-xs text-gray-600">
                <div className="w-4 h-4 rounded-sm bg-blue-600 mr-2 opacity-70"></div>
                <span>디자인 시스템 요소 (💙)</span>
              </div>
              <div className="flex items-center text-xs text-gray-600">
                <div className="w-4 h-4 rounded-sm bg-red-600 mr-2 opacity-70"></div>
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
          <div className="bg-white rounded-lg p-5 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">사용 방법</h3>
            <ol className="pl-5 mb-5 list-decimal">
              <li className="mb-2 text-sm leading-relaxed">분석하고 싶은 프레임을 선택하세요</li>
              <li className="mb-2 text-sm leading-relaxed">'커버리지 계산' 버튼을 클릭하세요</li>
              <li className="mb-2 text-sm leading-relaxed">
                결과를 확인하고 '영역 표시' 버튼으로 시각화하세요
              </li>
            </ol>

            <div className="bg-gray-50 p-4 rounded-md border-l-4 border-blue-600">
              <p className="m-0 text-xs leading-relaxed text-gray-700">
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
