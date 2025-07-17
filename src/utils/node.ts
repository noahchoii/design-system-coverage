import type { DesignSystemElement, NonDesignSystemElement } from '../types';

// 디자인 시스템 요소인지 확인하는 함수
export function isDesignSystemElement(node: SceneNode): boolean {
  return node.name.startsWith('💙');
}

// 노드의 영역을 계산하는 함수
export function calculateNodeArea(node: SceneNode): number {
  if (
    'width' in node &&
    'height' in node &&
    node.width !== undefined &&
    node.height !== undefined
  ) {
    return node.width * node.height;
  }
  return 0;
}

// 프레임을 기준으로 한 절대 좌표를 계산하는 함수
export function getAbsolutePosition(
  node: SceneNode,
  baseFrame: FrameNode,
): { x: number; y: number } {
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

// 디자인 시스템 요소 정보를 추출하는 함수
export function extractDesignSystemElement(
  node: SceneNode,
  baseFrame: FrameNode,
): DesignSystemElement {
  const area = calculateNodeArea(node);
  const absolutePos = getAbsolutePosition(node, baseFrame);

  return {
    id: node.id,
    name: node.name,
    width: 'width' in node && node.width !== undefined ? node.width : 0,
    height: 'height' in node && node.height !== undefined ? node.height : 0,
    area: area,
    x: absolutePos.x,
    y: absolutePos.y,
    children: extractDesignSystemChildren(node, baseFrame),
  };
}

// 디자인 시스템 요소의 자식들을 추출하는 함수
export function extractDesignSystemChildren(
  node: SceneNode,
  baseFrame: FrameNode,
): DesignSystemElement[] | undefined {
  if ('children' in node && node.children !== undefined && node.children.length > 0) {
    return node.children.map((child) => extractDesignSystemElement(child, baseFrame));
  }
  return undefined;
}

// 비디자인 시스템 요소 정보를 추출하는 함수
export function extractNonDesignSystemElement(
  node: SceneNode,
  baseFrame: FrameNode,
): NonDesignSystemElement {
  const area = calculateNodeArea(node);
  const absolutePos = getAbsolutePosition(node, baseFrame);

  // 최상위 프레임인지 확인 (baseFrame의 직접 자식 프레임)
  const isTopLevelFrame = node.type === 'FRAME' && node.parent === baseFrame;

  return {
    id: node.id,
    name: node.name,
    width: 'width' in node && node.width !== undefined ? node.width : 0,
    height: 'height' in node && node.height !== undefined ? node.height : 0,
    area: area,
    x: absolutePos.x,
    y: absolutePos.y,
    isFrame: node.type === 'FRAME',
    isTopLevelFrame: isTopLevelFrame,
  };
}
