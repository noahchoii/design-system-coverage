import type { DesignSystemElement, NonDesignSystemElement } from '../types';

// 하이라이트 저장을 위한 전역 변수
const highlightedNodes = new Map<string, readonly Paint[] | typeof figma.mixed>();

// 하이라이트 색상 상수
const HIGHLIGHT_COLORS = {
  DESIGN_SYSTEM: { r: 0, g: 0.5, b: 1 }, // 파란색
  NON_DESIGN_SYSTEM: { r: 1, g: 0, b: 0 }, // 빨간색
  OPACITY: 0.3,
} as const;

// 노드에 하이라이트를 적용하는 공통 함수
async function applyHighlightToNode(nodeId: string, color: { r: number; g: number; b: number }) {
  const node = await figma.getNodeByIdAsync(nodeId);

  if (!node || !('fills' in node) || node.fills === undefined) {
    return;
  }

  // 원본 스타일 저장
  highlightedNodes.set(node.id, node.fills);

  // 하이라이트 색상 적용
  const highlightFill: SolidPaint = {
    type: 'SOLID',
    color,
    opacity: HIGHLIGHT_COLORS.OPACITY,
  };

  node.fills = [highlightFill];
}

// 디자인 시스템 컴포넌트들을 하이라이트하는 함수
async function highlightDesignSystemElements(elements: DesignSystemElement[]) {
  const highlightPromises = elements
    .filter((element) => !element.name.toLowerCase().includes('frame')) // Frame 요소는 하이라이트하지 않음 (타입 체크로 확인)
    .map((element) => applyHighlightToNode(element.id, HIGHLIGHT_COLORS.DESIGN_SYSTEM));

  await Promise.all(highlightPromises);
}

// 비디자인 시스템 컴포넌트들을 하이라이트하는 함수
async function highlightNonDesignSystemElements(elements: NonDesignSystemElement[]) {
  const highlightPromises = elements
    .filter((element) => !element.isFrame) // Frame 요소는 하이라이트하지 않음
    .map((element) => applyHighlightToNode(element.id, HIGHLIGHT_COLORS.NON_DESIGN_SYSTEM));

  await Promise.all(highlightPromises);
}

// 시각적 하이라이트 함수
export async function highlightElements(
  designSystemElements: DesignSystemElement[],
  nonDesignSystemElements: NonDesignSystemElement[],
) {
  // 기존 하이라이트 제거
  await removeHighlights();

  // 디자인 시스템 컴포넌트와 비디자인 시스템 컴포넌트를 병렬로 하이라이트
  await Promise.all([
    highlightDesignSystemElements(designSystemElements),
    highlightNonDesignSystemElements(nonDesignSystemElements),
  ]);
}

// 단일 노드의 하이라이트를 제거하는 함수
async function removeHighlightFromNode(
  nodeId: string,
  originalFills: readonly Paint[] | typeof figma.mixed,
) {
  const node = await figma.getNodeByIdAsync(nodeId);

  if (node && 'fills' in node) {
    node.fills = originalFills;
  }
}

// 하이라이트 제거 함수
export async function removeHighlights() {
  const removePromises = Array.from(highlightedNodes.entries()).map(([nodeId, originalFills]) =>
    removeHighlightFromNode(nodeId, originalFills),
  );

  await Promise.all(removePromises);

  // 하이라이트 맵 초기화
  highlightedNodes.clear();
}
