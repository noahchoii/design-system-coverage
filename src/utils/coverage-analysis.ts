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
  totalElementCount: number;
  designSystemElementCount: number;
  nonDesignSystemElementCount: number;
}

// 빈 분석 결과를 생성하는 헬퍼 함수
function createEmptyResult(): NodeAnalysisResult {
  return {
    designSystemElements: [],
    nonDesignSystemElements: [],
    totalElementCount: 0,
    designSystemElementCount: 0,
    nonDesignSystemElementCount: 0,
  };
}

// 분석 결과를 병합하는 헬퍼 함수
function mergeAnalysisResults(target: NodeAnalysisResult, source: NodeAnalysisResult) {
  target.designSystemElements.push(...source.designSystemElements);
  target.nonDesignSystemElements.push(...source.nonDesignSystemElements);
  target.totalElementCount += source.totalElementCount;
  target.designSystemElementCount += source.designSystemElementCount;
  target.nonDesignSystemElementCount += source.nonDesignSystemElementCount;
}

// 노드가 분석에서 제외되어야 하는지 확인하는 함수
function shouldSkipNode(node: SceneNode) {
  return 'visible' in node && node.visible === false;
}

// 디자인 시스템 컴포넌트를 처리하는 함수
function processDesignSystemElement(node: SceneNode, baseFrame: FrameNode): NodeAnalysisResult {
  const result = createEmptyResult();
  const element = extractDesignSystemElement(node, baseFrame);
  result.designSystemElements.push(element);

  if (!shouldExcludeFromCoverage(node)) {
    result.totalElementCount += 1;
    result.designSystemElementCount += 1;
  }

  return result;
}

// Frame 요소를 처리하는 함수
function processFrameElement(
  node: FrameNode,
  baseFrame: FrameNode,
  isInNonDesignSystemFrame: boolean,
): NodeAnalysisResult {
  const result = createEmptyResult();
  const element = extractNonDesignSystemElement(node, baseFrame);
  result.nonDesignSystemElements.push(element);

  // 💙가 포함된 프레임인지 확인
  const isNonDesignSystemFrame = node.name.startsWith('💙') || isInNonDesignSystemFrame;

  // 자식들을 재귀적으로 분석
  for (const child of node.children) {
    const childAnalysis = analyzeNode(child, baseFrame, isNonDesignSystemFrame);
    mergeAnalysisResults(result, childAnalysis);
  }

  return result;
}

// 인스턴스 요소를 처리하는 함수
function processInstanceElement(node: InstanceNode, baseFrame: FrameNode): NodeAnalysisResult {
  const result = createEmptyResult();
  const element = extractNonDesignSystemElement(node, baseFrame);
  result.nonDesignSystemElements.push(element);

  result.totalElementCount += 1;
  result.nonDesignSystemElementCount += 1;

  return result;
}

// 리프 노드를 처리하는 함수
function processLeafNode(node: SceneNode, baseFrame: FrameNode): NodeAnalysisResult {
  const result = createEmptyResult();

  if (!shouldExcludeFromCoverage(node)) {
    const element = extractNonDesignSystemElement(node, baseFrame);
    result.nonDesignSystemElements.push(element);

    result.totalElementCount += 1;
    result.nonDesignSystemElementCount += 1;
  }

  return result;
}

// 자식이 있는 일반 노드를 처리하는 함수
function processNodeWithChildren(
  node: SceneNode,
  baseFrame: FrameNode,
  isInNonDesignSystemFrame: boolean,
): NodeAnalysisResult {
  const result = createEmptyResult();

  if ('children' in node && node.children !== undefined) {
    for (const child of node.children) {
      const childAnalysis = analyzeNode(child, baseFrame, isInNonDesignSystemFrame);
      mergeAnalysisResults(result, childAnalysis);
    }
  }

  return result;
}

// 재귀적으로 디자인 시스템 컴포넌트들을 찾는 함수
export function analyzeNode(
  node: SceneNode,
  baseFrame: FrameNode,
  isInNonDesignSystemFrame = false,
): NodeAnalysisResult {
  // visible이 false인 요소는 분석에서 제외
  if (shouldSkipNode(node)) {
    return createEmptyResult();
  }

  // 현재 노드가 디자인 시스템 컴포넌트인지 확인
  // 💙가 포함된 프레임 내부에 있는 경우 무조건 디자인 시스템이 아닌 것으로 처리
  if (isDesignSystemElement(node) && !isInNonDesignSystemFrame) {
    return processDesignSystemElement(node, baseFrame);
  }

  // 자식 요소가 있는 경우
  if ('children' in node && node.children !== undefined && node.children.length > 0) {
    // Frame 요소 처리
    if (node.type === 'FRAME') {
      return processFrameElement(node as FrameNode, baseFrame, isInNonDesignSystemFrame);
    }

    // 인스턴스 요소 처리
    if (node.type === 'INSTANCE' && !shouldExcludeFromCoverage(node)) {
      return processInstanceElement(node as InstanceNode, baseFrame);
    }

    // 일반 노드의 자식들 처리
    return processNodeWithChildren(node, baseFrame, isInNonDesignSystemFrame);
  }

  // 리프 노드 처리
  return processLeafNode(node, baseFrame);
}

// 커버리지 백분율을 계산하는 헬퍼 함수
function calculateCoveragePercentage(designSystemCount: number, totalCount: number) {
  if (totalCount === 0) return 0;

  const percentage = (designSystemCount / totalCount) * 100;
  return Math.round(percentage * 100) / 100; // 소수점 둘째 자리까지 반올림
}

// 프레임 정보를 추출하는 헬퍼 함수
function extractFrameInfo(frame: FrameNode) {
  return {
    width: frame.width,
    height: frame.height,
    x: frame.x,
    y: frame.y,
  };
}

// 선택된 프레임에 대한 커버리지 분석 함수
export function calculateCoverage(frame: FrameNode): CoverageResultMessage {
  const analysis = analyzeNode(frame, frame);

  const elementBasedCoverage = calculateCoveragePercentage(
    analysis.designSystemElementCount,
    analysis.totalElementCount,
  );

  return {
    type: 'coverage-result',
    data: {
      totalElementCount: analysis.totalElementCount,
      designSystemElementCount: analysis.designSystemElementCount,
      nonDesignSystemElementCount: analysis.nonDesignSystemElementCount,
      elementBasedCoverage,
      designSystemElements: analysis.designSystemElements,
      nonDesignSystemElements: analysis.nonDesignSystemElements,
      frameInfo: extractFrameInfo(frame),
    },
  };
}
