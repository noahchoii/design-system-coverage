import type { CoverageResultMessage, DesignSystemElement, NonDesignSystemElement } from '../types';
import {
  extractDesignSystemElement,
  extractNonDesignSystemElement,
  isDesignSystemElement,
  shouldExcludeFromCoverage,
} from './node';

// 노드 분석 결과 타입
interface NodeAnalysisResult {
  designSystemElements: DesignSystemElement[];
  nonDesignSystemElements: NonDesignSystemElement[];

  // 요소 개수 기반 데이터
  totalElementCount: number;
  designSystemElementCount: number;
  nonDesignSystemElementCount: number;
}

// 재귀적으로 디자인 시스템 요소들을 찾는 함수
export function analyzeNode(
  node: SceneNode,
  baseFrame: FrameNode,
  isInNonDesignSystemFrame = false,
): NodeAnalysisResult {
  const result: NodeAnalysisResult = {
    designSystemElements: [],
    nonDesignSystemElements: [],
    totalElementCount: 0,
    designSystemElementCount: 0,
    nonDesignSystemElementCount: 0,
  };

  // visible이 false인 요소는 분석에서 제외
  if ('visible' in node && node.visible === false) {
    return result;
  }

  // 현재 노드가 디자인 시스템 요소인지 확인
  // 💙가 포함된 프레임 내부에 있는 경우 무조건 디자인 시스템이 아닌 것으로 처리
  if (isDesignSystemElement(node) && !isInNonDesignSystemFrame) {
    const element = extractDesignSystemElement(node, baseFrame);
    result.designSystemElements.push(element);

    // 요소 개수 기반 계산
    if (!shouldExcludeFromCoverage(node)) {
      result.totalElementCount += 1;
      result.designSystemElementCount += 1;
    }

    // 디자인 시스템 요소라면 자식들을 별도로 분석하지 않음
    // (이미 부모 요소에 포함되어 있으므로)
    return result;
  }

  // 디자인 시스템 요소가 아닌 경우
  if ('children' in node && node.children !== undefined && node.children.length > 0) {
    // Frame 요소의 경우 시각적 표시를 위해 요소로 포함하지만 카운팅은 하지 않음
    if (node.type === 'FRAME') {
      const element = extractNonDesignSystemElement(node, baseFrame);
      result.nonDesignSystemElements.push(element);
      // Frame은 카운팅하지 않음 (자식 요소들만 카운팅)

      // 💙가 포함된 프레임인지 확인
      const isNonDesignSystemFrame = node.name.startsWith('💙') || isInNonDesignSystemFrame;

      // 자식들을 재귀적으로 분석
      for (const child of node.children) {
        const childAnalysis = analyzeNode(child, baseFrame, isNonDesignSystemFrame);

        // 결과 병합
        result.designSystemElements.push(...childAnalysis.designSystemElements);
        result.nonDesignSystemElements.push(...childAnalysis.nonDesignSystemElements);

        result.totalElementCount += childAnalysis.totalElementCount;
        result.designSystemElementCount += childAnalysis.designSystemElementCount;
        result.nonDesignSystemElementCount += childAnalysis.nonDesignSystemElementCount;
      }

      return result;
    }

    // 현재 노드가 컴포넌트 인스턴스라면 자체도 집계에 포함
    if (node.type === 'INSTANCE' && !shouldExcludeFromCoverage(node)) {
      const element = extractNonDesignSystemElement(node, baseFrame);
      result.nonDesignSystemElements.push(element);

      result.totalElementCount += 1;
      result.nonDesignSystemElementCount += 1;

      // 인스턴스의 경우 자식들은 분석하지 않음 (인스턴스 자체를 하나의 요소로 간주)
      return result;
    }

    // 자식이 있는 경우 자식들을 재귀적으로 분석
    for (const child of node.children) {
      const childAnalysis = analyzeNode(child, baseFrame, isInNonDesignSystemFrame);

      // 결과 병합
      result.designSystemElements.push(...childAnalysis.designSystemElements);
      result.nonDesignSystemElements.push(...childAnalysis.nonDesignSystemElements);

      result.totalElementCount += childAnalysis.totalElementCount;
      result.designSystemElementCount += childAnalysis.designSystemElementCount;
      result.nonDesignSystemElementCount += childAnalysis.nonDesignSystemElementCount;
    }
  } else {
    // 자식이 없는 경우 (leaf node)
    // Text와 Image 노드는 완전히 제외
    if (!shouldExcludeFromCoverage(node)) {
      const element = extractNonDesignSystemElement(node, baseFrame);
      result.nonDesignSystemElements.push(element);

      result.totalElementCount += 1;
      result.nonDesignSystemElementCount += 1;
    }
  }

  return result;
}

// 선택된 프레임에 대한 커버리지 분석 함수
export function calculateCoverage(frame: FrameNode): CoverageResultMessage {
  const analysis = analyzeNode(frame, frame);

  // 요소 개수 기반 커버리지
  const elementCoverage =
    analysis.totalElementCount > 0
      ? (analysis.designSystemElementCount / analysis.totalElementCount) * 100
      : 0;

  return {
    type: 'coverage-result',
    data: {
      // 요소 개수 기반 데이터
      totalElementCount: analysis.totalElementCount,
      designSystemElementCount: analysis.designSystemElementCount,
      nonDesignSystemElementCount: analysis.nonDesignSystemElementCount,
      elementBasedCoverage: Math.round(elementCoverage * 100) / 100,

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
