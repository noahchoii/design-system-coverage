import type { CoverageResultMessage, DesignSystemElement, NonDesignSystemElement } from '../types';
import {
  extractDesignSystemElement,
  extractNonDesignSystemElement,
  isDesignSystemElement,
} from './node';

// 재귀적으로 디자인 시스템 요소들을 찾는 함수
export function analyzeNode(
  node: SceneNode,
  baseFrame: FrameNode,
): {
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];
  designSystemArea: number;
  nonDesignSystemArea: number;
} {
  const designSystemElements: DesignSystemElement[] = [];
  const nonDesignSystemElements: NonDesignSystemElement[] = [];
  let designSystemArea = 0;
  let nonDesignSystemArea = 0;

  // 현재 노드가 디자인 시스템 요소인지 확인
  if (isDesignSystemElement(node)) {
    const element = extractDesignSystemElement(node, baseFrame);
    designSystemElements.push(element);
    designSystemArea += element.area;

    // 디자인 시스템 요소라면 모든 자식들도 디자인 시스템으로 간주하므로
    // 자식들은 별도로 분석하지 않음 (이미 부모 요소에 포함됨)
  } else {
    // 디자인 시스템 요소가 아니라면 자식들을 검사
    if ('children' in node && node.children !== undefined && node.children.length > 0) {
      for (const child of node.children) {
        const childAnalysis = analyzeNode(child, baseFrame);
        designSystemElements.push(...childAnalysis.designSystemElements);
        nonDesignSystemElements.push(...childAnalysis.nonDesignSystemElements);
        designSystemArea += childAnalysis.designSystemArea;
        nonDesignSystemArea += childAnalysis.nonDesignSystemArea;
      }
    } else {
      // 자식이 없고 디자인 시스템 요소도 아니라면 비디자인 시스템 요소로 분류
      const element = extractNonDesignSystemElement(node, baseFrame);
      nonDesignSystemElements.push(element);
      nonDesignSystemArea += element.area;
    }
  }

  return {
    designSystemElements,
    nonDesignSystemElements,
    designSystemArea,
    nonDesignSystemArea,
  };
}

// 선택된 프레임에 대한 커버리지 분석 함수
export function calculateCoverage(frame: FrameNode): CoverageResultMessage {
  const frameArea = frame.width * frame.height;
  const analysis = analyzeNode(frame, frame);

  const coverage = frameArea > 0 ? (analysis.designSystemArea / frameArea) * 100 : 0;

  return {
    type: 'coverage-result',
    data: {
      totalArea: frameArea,
      designSystemArea: analysis.designSystemArea,
      coverage: Math.round(coverage * 100) / 100, // 소수점 2자리까지
      designSystemNodeCount: analysis.designSystemElements.length,
      nonDesignSystemNodeCount: analysis.nonDesignSystemElements.length,
      designSystemElements: analysis.designSystemElements,
      nonDesignSystemElements: analysis.nonDesignSystemElements,
      frameInfo: {
        width: frame.width,
        height: frame.height,
        x: frame.x,
        y: frame.y,
      },
    },
  };
}
