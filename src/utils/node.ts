import type { DesignSystemElement, NonDesignSystemElement } from '../types';

// 디자인 시스템 컴포넌트인지 확인하는 함수
export function isDesignSystemElement(node: SceneNode) {
  // 💙가 포함된 요소 중 컴포넌트 인스턴스만 디자인 시스템 컴포넌트로 판단
  return node.name.startsWith('💙') && node.type === 'INSTANCE';
}

// 커버리지 계산에서 제외할 요소인지 확인하는 함수
export function shouldExcludeFromCoverage(node: SceneNode) {
  // 컴포넌트 인스턴스는 타입에 관계없이 포함
  if (node.type === 'INSTANCE') {
    return false;
  }

  // 텍스트 노드 제외
  if (node.type === 'TEXT') {
    return true;
  }

  // 이미지 관련 노드 제외 (Rectangle with image fill 등)
  if (node.type === 'RECTANGLE' && 'fills' in node && node.fills && Array.isArray(node.fills)) {
    const hasImageFill = node.fills.some(
      (fill) => fill && typeof fill === 'object' && 'type' in fill && fill.type === 'IMAGE',
    );
    if (hasImageFill) {
      return true;
    }
  }

  return false;
}

// 좌표 타입 정의
type Position = { x: number; y: number };

// 프레임을 기준으로 한 절대 좌표를 계산하는 함수
export function getAbsolutePosition(node: SceneNode, baseFrame: FrameNode): Position {
  let absoluteX = 0;
  let absoluteY = 0;

  // 현재 노드부터 baseFrame까지 부모 체인을 따라 올라가면서 좌표 누적
  let currentNode: SceneNode | null = node;

  while (currentNode && currentNode !== baseFrame) {
    if (
      'x' in currentNode &&
      'y' in currentNode &&
      currentNode.x !== undefined &&
      currentNode.y !== undefined
    ) {
      absoluteX += currentNode.x;
      absoluteY += currentNode.y;
    }

    // 부모 노드로 이동
    currentNode =
      currentNode.parent && currentNode.parent.type !== 'PAGE'
        ? (currentNode.parent as SceneNode)
        : null;
  }

  // 베이스 프레임 기준의 상대 좌표로 반환 (베이스 프레임의 좌표는 포함하지 않음)
  return { x: absoluteX, y: absoluteY };
}

// 디자인 시스템 컴포넌트 정보를 추출하는 함수
export function extractDesignSystemElement(
  node: SceneNode,
  baseFrame: FrameNode,
): DesignSystemElement {
  const absolutePos = getAbsolutePosition(node, baseFrame);

  return {
    id: node.id,
    name: node.name,
    width: node.width,
    height: node.height,
    x: absolutePos.x,
    y: absolutePos.y,
    children: extractDesignSystemChildren(node, baseFrame),
  };
}

// 디자인 시스템 컴포넌트의 자식들을 추출하는 함수
export function extractDesignSystemChildren(
  node: SceneNode,
  baseFrame: FrameNode,
): DesignSystemElement[] | undefined {
  if ('children' in node && node.children !== undefined && node.children.length > 0) {
    return node.children.map((child) => extractDesignSystemElement(child, baseFrame));
  }
  return undefined;
}

// 비디자인 시스템 컴포넌트 정보를 추출하는 함수
export function extractNonDesignSystemElement(
  node: SceneNode,
  baseFrame: FrameNode,
): NonDesignSystemElement {
  const absolutePos = getAbsolutePosition(node, baseFrame);

  // 최상위 프레임인지 확인 (baseFrame의 직접 자식 프레임)
  const isTopLevelFrame = node.type === 'FRAME' && node.parent === baseFrame;

  return {
    id: node.id,
    name: node.name,
    width: node.width,
    height: node.height,
    x: absolutePos.x,
    y: absolutePos.y,
    isFrame: node.type === 'FRAME',
    isTopLevelFrame: isTopLevelFrame,
  };
}
