// Figma 플러그인 메인 로직
// 디자인 시스템 커버리지 계산

import type { CoverageResultMessage, PluginMessage, UIMessage } from '../src/types';
import { calculateCoverage } from '../src/utils/coverage-analysis';
import { highlightElements, removeHighlights } from '../src/utils/highlight';

// 메인 플러그인 로직
figma.showUI(__html__, {
  width: 400,
  height: 600,
  title: 'Vapor Coverage',
});

// 플러그인 시작 시 현재 선택된 프레임이 있으면 자동으로 계산
const initialSelection = figma.currentPage.selection;
if (initialSelection.length === 1 && initialSelection[0].type === 'FRAME') {
  // 약간의 지연을 두어 UI가 완전히 로드된 후 계산
  setTimeout(() => {
    calculateAndSendCoverage(initialSelection[0] as FrameNode);
  }, 100);
}

// 전역 변수로 마지막 분석 결과 저장
let lastAnalysisResult: CoverageResultMessage | null = null;

// 커버리지 계산 함수 (재사용 가능하도록 분리)
function calculateAndSendCoverage(frameNode: FrameNode) {
  try {
    const result = calculateCoverage(frameNode);
    lastAnalysisResult = result;
    figma.ui.postMessage(result);
  } catch (error) {
    const errorMessage: UIMessage = {
      type: 'error',
      message: `분석 중 오류가 발생했습니다: ${error}`,
    };
    figma.ui.postMessage(errorMessage);
  }
}

// 선택 변경 이벤트 리스너 추가
figma.on('selectionchange', () => {
  const selection = figma.currentPage.selection;

  // 단일 프레임이 선택된 경우 자동으로 커버리지 계산
  if (selection.length === 1 && selection[0].type === 'FRAME') {
    calculateAndSendCoverage(selection[0] as FrameNode);
  } else {
    // 프레임이 선택되지 않은 경우 하이라이트 제거
    removeHighlights();
    lastAnalysisResult = null;

    // UI에 초기 상태 메시지 전송
    const resetMessage: UIMessage = {
      type: 'reset',
      message: '프레임을 선택해서 커버리지를 확인하세요.',
    };
    figma.ui.postMessage(resetMessage);
  }
});

// UI에서 메시지 수신 처리
figma.ui.onmessage = (msg: PluginMessage) => {
  if (msg.type === 'calculate-coverage') {
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      const errorMessage: UIMessage = {
        type: 'error',
        message: '프레임을 선택해주세요.',
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    const selectedNode = selection[0];

    if (selectedNode.type !== 'FRAME') {
      const errorMessage: UIMessage = {
        type: 'error',
        message: '프레임을 선택해주세요.',
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    // 공통 함수 사용
    calculateAndSendCoverage(selectedNode as FrameNode);
  }

  if (msg.type === 'highlight-nodes') {
    if (lastAnalysisResult) {
      highlightElements(
        lastAnalysisResult.data.designSystemElements,
        lastAnalysisResult.data.nonDesignSystemElements,
      );
    }
  }

  if (msg.type === 'remove-highlight') {
    removeHighlights();
  }
};
