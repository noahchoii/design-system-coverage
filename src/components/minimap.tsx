import { useState, useEffect } from "react";
import { DesignSystemElement, NonDesignSystemElement, FrameInfo } from "../types";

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

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 캔버스 크기를 프레임 비율에 맞게 동적으로 계산
    const maxWidth = 300;
    const maxHeight = 250;
    const frameRatio = frameInfo.width / frameInfo.height;

    let canvasWidth, canvasHeight;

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
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 프레임 테두리
    ctx.strokeStyle = "#ddd";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);

    // 스케일 계산
    const scaleX = canvasWidth / frameInfo.width;
    const scaleY = canvasHeight / frameInfo.height;

    // 요소를 그리는 함수
    const drawElement = (
      element: DesignSystemElement | NonDesignSystemElement,
      isDesignSystem: boolean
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
          ctx.fillStyle = "#0066cc"; // 디자인 시스템: 파란색
        } else {
          const nonDesignElement = element as NonDesignSystemElement;
          if (nonDesignElement.isFrame) {
            if (nonDesignElement.isTopLevelFrame) {
              ctx.fillStyle = "#f0f0f5"; // 최상위 프레임: 밝은 회색
            } else {
              ctx.fillStyle = "#cdced6"; // 하위 프레임: 중간 회색
            }
          } else {
            ctx.fillStyle = "#8c8f9f"; // 비디자인 시스템 일반 요소: 진한 회색
          }
        }

        ctx.fillRect(canvasX, canvasY, canvasElementWidth, canvasElementHeight);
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
    <div className="minimap-container">
      <h3>시각적 커버리지 맵</h3>
      <canvas ref={setCanvas} className="minimap-canvas" />
      <div className="minimap-legend">
        <div className="minimap-legend-item">
          <span className="minimap-legend-color design-system"></span>
          <span>디자인 시스템</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color top-level-frame"></span>
          <span>최상위 프레임</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color sub-frame"></span>
          <span>하위 프레임</span>
        </div>
        <div className="minimap-legend-item">
          <span className="minimap-legend-color non-design-element"></span>
          <span>일반 요소</span>
        </div>
      </div>
    </div>
  );
}
