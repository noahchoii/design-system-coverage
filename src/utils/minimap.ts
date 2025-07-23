import type { DesignSystemElement, FrameInfo, NonDesignSystemElement } from '../types';

// 캔버스 크기 계산 결과 타입
export interface CanvasSize {
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
}

// 캔버스 크기를 프레임 비율에 맞게 계산하는 함수
export function calculateCanvasSize(frameInfo: FrameInfo, maxWidth = 300): CanvasSize {
  const maxHeight = 999999;
  const frameRatio = frameInfo.width / frameInfo.height;

  let canvasWidth: number;
  let canvasHeight: number;

  if (frameRatio > maxWidth / maxHeight) {
    // 프레임이 더 가로로 긴 경우
    canvasWidth = maxWidth;
    canvasHeight = maxWidth / frameRatio;
  } else {
    // 프레임이 더 세로로 긴 경우
    canvasWidth = maxHeight * frameRatio;
    canvasHeight = maxHeight;
  }

  const scaleX = canvasWidth / frameInfo.width;
  const scaleY = canvasHeight / frameInfo.height;

  return {
    width: canvasWidth,
    height: canvasHeight,
    scaleX,
    scaleY,
  };
}

// 캔버스 배경을 그리는 함수
export function drawCanvasBackground(ctx: CanvasRenderingContext2D, canvasSize: CanvasSize): void {
  // 캔버스 초기화
  ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);

  // 배경 (회색)
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

  // 프레임 테두리
  ctx.strokeStyle = '#ddd';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, canvasSize.width, canvasSize.height);
}

// 요소가 프레임 영역 내에 있는지 확인하는 함수
export function isElementInFrame(
  element: DesignSystemElement | NonDesignSystemElement,
  frameInfo: FrameInfo,
): boolean {
  return (
    element.x >= 0 && element.y >= 0 && element.x < frameInfo.width && element.y < frameInfo.height
  );
}

// 캔버스 좌표 계산 함수
export function calculateCanvasCoordinates(
  element: DesignSystemElement | NonDesignSystemElement,
  canvasSize: CanvasSize,
) {
  return {
    x: element.x * canvasSize.scaleX,
    y: element.y * canvasSize.scaleY,
    width: element.width * canvasSize.scaleX,
    height: element.height * canvasSize.scaleY,
  };
}

// 요소 색상을 결정하는 함수
export function getElementColor(
  element: DesignSystemElement | NonDesignSystemElement,
  isDesignSystem: boolean,
): string {
  if (isDesignSystem) {
    return '#5E8FFC'; // 디자인 시스템: 파란색
  }

  const nonDesignElement = element as NonDesignSystemElement;
  if (nonDesignElement.isFrame) {
    if (nonDesignElement.isTopLevelFrame) {
      return '#f0f0f5'; // 최상위 프레임: 밝은 회색
    }
    return '#cdced6'; // 하위 프레임: 중간 회색
  }

  return '#FF9295'; // 비디자인 시스템 일반 요소: 빨간색
}

// 프레임 요소인지 확인하는 함수
export function isFrameElement(
  element: DesignSystemElement | NonDesignSystemElement,
  isDesignSystem: boolean,
): boolean {
  if (isDesignSystem) {
    // 디자인 시스템 컴포넌트의 경우 name에 'Frame'이 포함되어 있는지 확인
    return element.name.toLowerCase().includes('frame');
  }

  // 비디자인 시스템 컴포넌트의 경우 isFrame 속성 확인
  const nonDesignElement = element as NonDesignSystemElement;
  return nonDesignElement.isFrame;
}

// 점선 테두리를 그리는 함수
export function drawDashedBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  ctx.strokeStyle = '#888888';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]); // 점선 패턴 (3px 선, 3px 공백)
  ctx.strokeRect(x, y, width, height);
  ctx.setLineDash([]); // 점선 패턴 초기화
}
