// Figma 플러그인 메인 로직
// 디자인 시스템 커버리지 계산

import { CoverageResultMessage, PluginMessage, UIMessage } from "../src/types";
import { calculateCoverage } from "../src/utils/coverageAnalysis";
import { highlightElements, removeHighlights } from "../src/utils/highlightUtils";

// 메인 플러그인 로직
figma.showUI(__html__, {
  width: 400,
  height: 600,
  title: "Design System Coverage",
});

// 전역 변수로 마지막 분석 결과 저장
let lastAnalysisResult: CoverageResultMessage | null = null;

// UI에서 메시지 수신 처리
figma.ui.onmessage = (msg: PluginMessage) => {
  if (msg.type === "calculate-coverage") {
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      const errorMessage: UIMessage = {
        type: "error",
        message: "프레임을 선택해주세요.",
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    const selectedNode = selection[0];

    if (selectedNode.type !== "FRAME") {
      const errorMessage: UIMessage = {
        type: "error",
        message: "프레임을 선택해주세요.",
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    try {
      const result = calculateCoverage(selectedNode as FrameNode);
      lastAnalysisResult = result;
      figma.ui.postMessage(result);
    } catch (error) {
      const errorMessage: UIMessage = {
        type: "error",
        message: `분석 중 오류가 발생했습니다: ${error}`,
      };
      figma.ui.postMessage(errorMessage);
    }
  }

  if (msg.type === "highlight-nodes") {
    if (lastAnalysisResult) {
      highlightElements(
        lastAnalysisResult.data.designSystemElements,
        lastAnalysisResult.data.nonDesignSystemElements
      );
    }
  }

  if (msg.type === "remove-highlight") {
    removeHighlights();
  }
};
