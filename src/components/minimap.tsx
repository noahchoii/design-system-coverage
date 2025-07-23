import { useCallback, useEffect, useState } from 'react';

import type { DesignSystemElement, FrameInfo, NonDesignSystemElement } from '../types';
import {
  type CanvasSize,
  calculateCanvasCoordinates,
  calculateCanvasSize,
  drawCanvasBackground,
  drawDashedBorder,
  getElementColor,
  isElementInFrame,
  isFrameElement,
} from '../utils/minimap';
import { MinimapLegend } from './minimap-legend';

interface MinimapProps {
  frameInfo: FrameInfo;
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];
}

export function Minimap({
  frameInfo,
  designSystemElements,
  nonDesignSystemElements,
}: MinimapProps) {
  const { setCanvas } = useMinimap(frameInfo, designSystemElements, nonDesignSystemElements);

  return (
    <div className="mt-4 rounded-lg bg-white p-5 shadow-sm">
      <h3 className="mb-4 font-semibold text-base text-gray-900">시각적 커버리지 맵</h3>
      <canvas
        ref={setCanvas}
        className="minimap-canvas mx-auto block rounded border border-gray-300 bg-white"
      />
      <MinimapLegend />
    </div>
  );
}

// 미니맵 렌더링을 위한 커스텀 훅
export function useMinimap(
  frameInfo: FrameInfo,
  designSystemElements: DesignSystemElement[],
  nonDesignSystemElements: NonDesignSystemElement[],
) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

  // 단일 요소를 그리는 함수
  const drawElement = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      element: DesignSystemElement | NonDesignSystemElement,
      isDesignSystem: boolean,
      canvasSize: CanvasSize,
    ) => {
      // 프레임 영역 내에 있는 요소만 그리기
      if (!isElementInFrame(element, frameInfo)) {
        return;
      }

      const coordinates = calculateCanvasCoordinates(element, canvasSize);
      const color = getElementColor(element, isDesignSystem);

      // 요소 채우기
      ctx.fillStyle = color;
      ctx.fillRect(coordinates.x, coordinates.y, coordinates.width, coordinates.height);

      // Frame 요소에 점선 테두리 추가
      if (isFrameElement(element, isDesignSystem)) {
        drawDashedBorder(ctx, coordinates.x, coordinates.y, coordinates.width, coordinates.height);
      }
    },
    [frameInfo],
  );

  // 모든 요소를 렌더링하는 함수
  const renderElements = useCallback(
    (ctx: CanvasRenderingContext2D, canvasSize: CanvasSize) => {
      // 비디자인 시스템 컴포넌트들 먼저 그리기
      nonDesignSystemElements.forEach((element) => {
        drawElement(ctx, element, false, canvasSize);
      });

      // 디자인 시스템 컴포넌트들 나중에 그리기 (위에 표시되도록)
      designSystemElements.forEach((element) => {
        drawElement(ctx, element, true, canvasSize);
      });
    },
    [designSystemElements, nonDesignSystemElements, drawElement],
  );

  // 캔버스 렌더링 효과
  useEffect(() => {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const canvasSize = calculateCanvasSize(frameInfo);

    // 캔버스 크기 설정
    canvas.width = canvasSize.width;
    canvas.height = canvasSize.height;

    // 배경 그리기
    drawCanvasBackground(ctx, canvasSize);

    // 요소들 렌더링
    renderElements(ctx, canvasSize);
  }, [canvas, frameInfo, renderElements]);

  return { canvas, setCanvas };
}
