import { useEffect, useState } from 'react';

import type { DesignSystemElement, FrameInfo, NonDesignSystemElement } from '../types';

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
  const canvasRef = useState<HTMLCanvasElement | null>(null);
  const [canvas, setCanvas] = canvasRef;

  useEffect(() => {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 캔버스 크기를 프레임 비율에 맞게 동적으로 계산
    const maxWidth = 300;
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

    // 캔버스 크기 설정
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // 캔버스 초기화
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 배경 (회색)
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 프레임 테두리
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);

    // 스케일 계산
    const scaleX = canvasWidth / frameInfo.width;
    const scaleY = canvasHeight / frameInfo.height;

    // 요소를 그리는 함수
    const drawElement = (
      element: DesignSystemElement | NonDesignSystemElement,
      isDesignSystem: boolean,
    ) => {
      // 이미 베이스 프레임 기준으로 계산된 상대 좌표 사용
      const relativeX = element.x;
      const relativeY = element.y;

      // 캔버스 좌표로 변환
      const canvasX = relativeX * scaleX;
      const canvasY = relativeY * scaleY;
      const canvasElementWidth = element.width * scaleX;
      const canvasElementHeight = element.height * scaleY;

      // 프레임 영역 내에 있는 요소만 그리기
      if (
        relativeX >= 0 &&
        relativeY >= 0 &&
        relativeX < frameInfo.width &&
        relativeY < frameInfo.height
      ) {
        // 색상 결정
        if (isDesignSystem) {
          ctx.fillStyle = '#5E8FFC'; // 디자인 시스템: 파란색
        } else {
          const nonDesignElement = element as NonDesignSystemElement;
          if (nonDesignElement.isFrame) {
            if (nonDesignElement.isTopLevelFrame) {
              ctx.fillStyle = '#f0f0f5'; // 최상위 프레임: 밝은 회색
            } else {
              ctx.fillStyle = '#cdced6'; // 하위 프레임: 중간 회색
            }
          } else {
            ctx.fillStyle = '#FF9295'; // 비디자인 시스템 일반 요소: 진한 회색
          }
        }

        ctx.fillRect(canvasX, canvasY, canvasElementWidth, canvasElementHeight);

        // Frame 요소에 점선 테두리 추가 (디자인 시스템, 비디자인 시스템 모두)
        let isFrameElement = false;
        if (isDesignSystem) {
          // 디자인 시스템 요소의 경우 name에 'Frame'이 포함되어 있는지 확인
          isFrameElement = element.name.toLowerCase().includes('frame');
        } else {
          // 비디자인 시스템 요소의 경우 isFrame 속성 확인
          const nonDesignElement = element as NonDesignSystemElement;
          isFrameElement = nonDesignElement.isFrame;
        }

        if (isFrameElement) {
          ctx.strokeStyle = '#888888';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]); // 점선 패턴 (3px 선, 3px 공백)
          ctx.strokeRect(canvasX, canvasY, canvasElementWidth, canvasElementHeight);
          ctx.setLineDash([]); // 점선 패턴 초기화
        }
      }
    };

    // 비디자인 시스템 요소들 먼저 그리기
    nonDesignSystemElements.forEach((element) => {
      drawElement(element, false);
    });

    // 디자인 시스템 요소들 나중에 그리기 (위에 표시되도록)
    designSystemElements.forEach((element) => {
      drawElement(element, true);
    });
  }, [canvas, frameInfo, designSystemElements, nonDesignSystemElements]);

  return (
    <div className="mt-4 rounded-lg bg-white p-5 shadow-sm">
      <h3 className="mb-4 font-semibold text-base text-gray-900">시각적 커버리지 맵</h3>
      <canvas
        ref={setCanvas}
        className="minimap-canvas mx-auto block rounded border border-gray-300 bg-white"
      />
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <div className="flex min-w-0 items-center gap-1.5 text-gray-600 text-xs">
          <span className="h-3 w-3 rounded-sm bg-blue-600 opacity-70" />
          <span>디자인 시스템</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-gray-600 text-xs">
          <span className="h-3 w-3 rounded-sm bg-red-400 opacity-70" />
          <span>일반 요소</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-gray-600 text-xs">
          <span className="relative h-3 w-3 rounded-sm bg-gray-300 opacity-70">
            <span className="absolute inset-0 rounded-sm border border-gray-600 border-dashed" />
          </span>
          <span>프레임</span>
        </div>
      </div>
    </div>
  );
}
