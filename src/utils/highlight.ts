import type { DesignSystemElement, NonDesignSystemElement } from '../types';

// 하이라이트 저장을 위한 전역 변수
const highlightedNodes = new Map<string, readonly Paint[] | typeof figma.mixed>();

// 시각적 하이라이트 함수
export function highlightElements(
  designSystemElements: DesignSystemElement[],
  nonDesignSystemElements: NonDesignSystemElement[],
) {
  // 기존 하이라이트 제거
  removeHighlights();

  // 디자인 시스템 요소들을 파란색으로 하이라이트 (Frame 제외)
  designSystemElements.forEach(async (element) => {
    const node = await figma.getNodeByIdAsync(element.id);
    if (node && 'fills' in node && node.fills !== undefined && node.type !== 'FRAME') {
      // 원본 스타일 저장
      highlightedNodes.set(node.id, node.fills);

      // 반투명 파란색 오버레이 추가
      const highlightFill: SolidPaint = {
        type: 'SOLID',
        color: { r: 0, g: 0.5, b: 1 },
        opacity: 0.3,
      };

      node.fills = [highlightFill];
    }
  });

  // 비디자인 시스템 요소들을 빨간색으로 하이라이트 (Frame 제외)
  nonDesignSystemElements.forEach(async (element) => {
    // Frame 요소는 하이라이트하지 않음
    if (element.isFrame) {
      return;
    }

    const node = await figma.getNodeByIdAsync(element.id);
    if (node && 'fills' in node && node.fills !== undefined) {
      // 원본 스타일 저장
      highlightedNodes.set(node.id, node.fills);

      // 반투명 빨간색 오버레이 추가
      const highlightFill: SolidPaint = {
        type: 'SOLID',
        color: { r: 1, g: 0, b: 0 },
        opacity: 0.3,
      };

      node.fills = [highlightFill];
    }
  });
}

// 하이라이트 제거 함수
export function removeHighlights() {
  highlightedNodes.forEach(async (originalFills, nodeId) => {
    const node = await figma.getNodeByIdAsync(nodeId);
    if (node && 'fills' in node) {
      node.fills = originalFills;
    }
  });

  // 하이라이트 맵 초기화
  highlightedNodes.clear();
}
