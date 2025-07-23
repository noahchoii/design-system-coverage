import { useEffect, useState } from 'react';

import { Minimap } from './components/minimap';
import type { DesignSystemElement, FrameInfo, NonDesignSystemElement } from './types';
import './global.css';

interface CoverageData {
  // 요소 개수 기반 데이터
  totalElementCount: number;
  designSystemElementCount: number;
  nonDesignSystemElementCount: number;
  elementBasedCoverage: number;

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
        case 'coverage-result':
          setCoverageData(data);
          setIsCalculating(false);
          setError(null);
          break;
        case 'error':
          setError(message);
          setIsCalculating(false);
          break;
        case 'reset':
          setCoverageData(null);
          setIsCalculating(false);
          setError(null);
          setIsHighlighted(false);
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleCalculateCoverage = () => {
    setIsCalculating(true);
    setError(null);
    parent.postMessage(
      {
        pluginMessage: { type: 'calculate-coverage' },
      },
      '*',
    );
  };

  const handleToggleHighlight = () => {
    if (isHighlighted) {
      parent.postMessage(
        {
          pluginMessage: { type: 'remove-highlight' },
        },
        '*',
      );
    } else {
      parent.postMessage(
        {
          pluginMessage: { type: 'highlight-nodes' },
        },
        '*',
      );
    }
    setIsHighlighted(!isHighlighted);
  };

  return (
    <div className="min-h-screen p-5">
      <header className="mb-8 text-center">
        <h1 className="mb-2 font-semibold text-2xl text-gray-900">디자인 시스템 커버리지</h1>
        <p className="text-gray-600 text-sm leading-relaxed">
          프레임을 선택하면 자동으로 Vapor 디자인 시스템 커버리지를 계산합니다
        </p>
      </header>

      <div className="mx-auto max-w-sm">
        <div className="mb-6 flex gap-3">
          <button
            onClick={handleCalculateCoverage}
            disabled={isCalculating}
            className="flex-1 cursor-pointer rounded-md border-none bg-blue-600 px-5 py-3 font-medium text-sm text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {isCalculating ? '계산 중...' : '다시 계산'}
          </button>

          {coverageData && (
            <button
              onClick={handleToggleHighlight}
              className="cursor-pointer whitespace-nowrap rounded-md border-none bg-green-600 px-4 py-3 font-medium text-sm text-white transition-colors hover:bg-green-700"
            >
              {isHighlighted ? '하이라이트 제거' : '영역 표시'}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-5 rounded-md border border-red-200 bg-red-100 p-3 text-red-800">
            <p className="m-0 text-sm">{error}</p>
          </div>
        )}

        {coverageData && (
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <div className="mb-6 text-center">
              <div className="mb-4 flex flex-col items-center">
                <span className="font-bold text-4xl text-blue-600 leading-none">
                  {coverageData.elementBasedCoverage.toFixed(1)}%
                </span>
                <span className="mt-1 text-gray-600 text-sm">Coverage</span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className="coverage-fill h-full"
                  style={{ width: `${coverageData.elementBasedCoverage}%` }}
                />
              </div>
            </div>

            <div className="mb-5 border-gray-200 border-t pt-5">
              <div className="flex items-center justify-between border-gray-100 border-b py-2">
                <span className="text-gray-600 text-sm">전체 요소 수</span>
                <span className="font-semibold text-gray-900 text-sm">
                  {coverageData.totalElementCount}개
                </span>
              </div>

              <div className="flex items-center justify-between border-gray-100 border-b py-2">
                <span className="text-gray-600 text-sm">디자인 시스템 컴포넌트 수</span>
                <span className="font-semibold text-gray-900 text-sm">
                  {coverageData.designSystemElementCount}개
                </span>
              </div>

              <div className="flex items-center justify-between border-gray-100 border-b py-2">
                <span className="text-gray-600 text-sm">일반 요소 수</span>
                <span className="font-semibold text-gray-900 text-sm">
                  {coverageData.nonDesignSystemElementCount}개
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-gray-600 text-sm">Coverage</span>
                <span className="font-semibold text-gray-900 text-sm">
                  {coverageData.elementBasedCoverage.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="mb-4 border-gray-200 border-t pt-4">
              <div className="mb-2 flex items-center text-gray-600 text-xs">
                <div className="mr-2 h-4 w-4 rounded-sm bg-blue-600 opacity-70" />
                <span>디자인 시스템 컴포넌트 (💙)</span>
              </div>
              <div className="flex items-center text-gray-600 text-xs">
                <div className="mr-2 h-4 w-4 rounded-sm bg-red-400 opacity-70" />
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
          <div className="rounded-lg bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold text-gray-900 text-lg">사용 방법</h3>
            <ol className="mb-5 list-decimal pl-5">
              <li className="mb-2 text-sm leading-relaxed">분석하고 싶은 프레임을 선택하세요</li>
              <li className="mb-2 text-sm leading-relaxed">'커버리지 계산' 버튼을 클릭하세요</li>
              <li className="mb-2 text-sm leading-relaxed">
                결과를 확인하고 '영역 표시' 버튼으로 시각화하세요
              </li>
            </ol>

            <div className="rounded-md border-blue-600 border-l-4 bg-gray-50 p-4">
              <p className="m-0 text-gray-700 text-xs leading-relaxed">
                <strong>💙</strong>로 시작하는 컴포넌트 이름은 디자인 시스템 컴포넌트로 간주됩니다.
                <br />
                <br />
                <strong>Coverage:</strong> 텍스트, 이미지, 프레임을 제외한 실제 UI 요소들 중 디자인
                시스템 요소의 비율을 계산합니다.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
