// Figma 플러그인 메인 로직
// 디자인 시스템 커버리지 계산

import {
  CoverageResultMessage,
  UIMessage,
  DesignSystemElement,
  NonDesignSystemElement,
} from "../src/types";

// 디자인 시스템 요소인지 확인하는 함수
function isDesignSystemElement(node: SceneNode): boolean {
  return node.name.startsWith("💙");
}

// 노드의 영역을 계산하는 함수
function calculateNodeArea(node: SceneNode): number {
  if ("width" in node && "height" in node) {
    return node.width * node.height;
  }
  return 0;
}

// 디자인 시스템 요소 정보를 추출하는 함수
function extractDesignSystemElement(node: SceneNode): DesignSystemElement {
  const area = calculateNodeArea(node);
  return {
    id: node.id,
    name: node.name,
    width: "width" in node ? node.width : 0,
    height: "height" in node ? node.height : 0,
    area: area,
    x: "x" in node ? node.x : 0,
    y: "y" in node ? node.y : 0,
    children: extractDesignSystemChildren(node),
  };
}

// 디자인 시스템 요소의 자식들을 추출하는 함수
function extractDesignSystemChildren(node: SceneNode): DesignSystemElement[] | undefined {
  if ("children" in node && node.children.length > 0) {
    return node.children.map((child) => extractDesignSystemElement(child));
  }
  return undefined;
}

// 비디자인 시스템 요소 정보를 추출하는 함수
function extractNonDesignSystemElement(node: SceneNode): NonDesignSystemElement {
  const area = calculateNodeArea(node);
  return {
    id: node.id,
    name: node.name,
    width: "width" in node ? node.width : 0,
    height: "height" in node ? node.height : 0,
    area: area,
    x: "x" in node ? node.x : 0,
    y: "y" in node ? node.y : 0,
  };
}

// 재귀적으로 디자인 시스템 요소들을 찾는 함수
function analyzeNode(node: SceneNode): {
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
    const element = extractDesignSystemElement(node);
    designSystemElements.push(element);
    designSystemArea += element.area;

    // 디자인 시스템 요소라면 모든 자식들도 디자인 시스템으로 간주
    if ("children" in node) {
      const childrenAnalysis = analyzeDesignSystemChildren(node);
      designSystemArea += childrenAnalysis.totalArea;
    }
  } else {
    // 디자인 시스템 요소가 아니라면 자식들을 검사
    if ("children" in node && node.children.length > 0) {
      for (const child of node.children) {
        const childAnalysis = analyzeNode(child);
        designSystemElements.push(...childAnalysis.designSystemElements);
        nonDesignSystemElements.push(...childAnalysis.nonDesignSystemElements);
        designSystemArea += childAnalysis.designSystemArea;
        nonDesignSystemArea += childAnalysis.nonDesignSystemArea;
      }
    } else {
      // 자식이 없고 디자인 시스템 요소도 아니라면 비디자인 시스템 요소로 분류
      const element = extractNonDesignSystemElement(node);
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

// 디자인 시스템 요소의 모든 자식들의 영역을 계산하는 함수
function analyzeDesignSystemChildren(node: SceneNode): { totalArea: number } {
  let totalArea = 0;

  if ("children" in node) {
    for (const child of node.children) {
      totalArea += calculateNodeArea(child);
      if ("children" in child) {
        totalArea += analyzeDesignSystemChildren(child).totalArea;
      }
    }
  }

  return { totalArea };
}

// 선택된 프레임에 대한 커버리지 분석 함수
function calculateCoverage(frame: FrameNode): CoverageResultMessage {
  const frameArea = frame.width * frame.height;
  const analysis = analyzeNode(frame);

  const coverage = frameArea > 0 ? (analysis.designSystemArea / frameArea) * 100 : 0;

  return {
    type: "coverage-result",
    data: {
      totalArea: frameArea,
      designSystemArea: analysis.designSystemArea,
      coverage: Math.round(coverage * 100) / 100, // 소수점 2자리까지
      designSystemNodeCount: analysis.designSystemElements.length,
      nonDesignSystemNodeCount: analysis.nonDesignSystemElements.length,
      designSystemElements: analysis.designSystemElements,
      nonDesignSystemElements: analysis.nonDesignSystemElements,
    },
  };
}

// 하이라이트 저장을 위한 전역 변수
const highlightedNodes = new Map<string, readonly Paint[] | typeof figma.mixed>();

// 시각적 하이라이트 함수
function highlightElements(
  designSystemElements: DesignSystemElement[],
  nonDesignSystemElements: NonDesignSystemElement[]
) {
  // 기존 하이라이트 제거
  removeHighlights();

  // 디자인 시스템 요소들을 파란색으로 하이라이트
  designSystemElements.forEach((element) => {
    const node = figma.getNodeById(element.id);
    if (node && "fills" in node) {
      // 원본 스타일 저장
      highlightedNodes.set(node.id, node.fills);

      // 반투명 파란색 오버레이 추가
      const highlightFill: SolidPaint = {
        type: "SOLID",
        color: { r: 0, g: 0.5, b: 1 },
        opacity: 0.3,
      };

      node.fills = [highlightFill];
    }
  });

  // 비디자인 시스템 요소들을 빨간색으로 하이라이트
  nonDesignSystemElements.forEach((element) => {
    const node = figma.getNodeById(element.id);
    if (node && "fills" in node) {
      // 원본 스타일 저장
      highlightedNodes.set(node.id, node.fills);

      // 반투명 빨간색 오버레이 추가
      const highlightFill: SolidPaint = {
        type: "SOLID",
        color: { r: 1, g: 0, b: 0 },
        opacity: 0.3,
      };

      node.fills = [highlightFill];
    }
  });
}

// 하이라이트 제거 함수
function removeHighlights() {
  highlightedNodes.forEach((originalFills, nodeId) => {
    const node = figma.getNodeById(nodeId);
    if (node && "fills" in node) {
      node.fills = originalFills;
    }
  });

  // 하이라이트 맵 초기화
  highlightedNodes.clear();
}

// 메인 플러그인 로직
figma.showUI(__html__, {
  width: 400,
  height: 600,
  title: "Design System Coverage",
});

// 전역 변수로 마지막 분석 결과 저장
let lastAnalysisResult: CoverageResultMessage | null = null;

// UI에서 메시지 수신 처리
figma.ui.onmessage = (msg) => {
  if (msg.type === "calculate-coverage") {
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      const errorMessage: UIMessage = {
        type: "error",
        message: "프레임을 선택해주세요.",
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    const selectedNode = selection[0];

    if (selectedNode.type !== "FRAME") {
      const errorMessage: UIMessage = {
        type: "error",
        message: "프레임을 선택해주세요.",
      };
      figma.ui.postMessage(errorMessage);
      return;
    }

    try {
      const result = calculateCoverage(selectedNode as FrameNode);
      lastAnalysisResult = result;
      figma.ui.postMessage(result);
    } catch (error) {
      const errorMessage: UIMessage = {
        type: "error",
        message: `분석 중 오류가 발생했습니다: ${error}`,
      };
      figma.ui.postMessage(errorMessage);
    }
  }

  if (msg.type === "highlight-nodes") {
    if (lastAnalysisResult) {
      highlightElements(
        lastAnalysisResult.data.designSystemElements,
        lastAnalysisResult.data.nonDesignSystemElements
      );
    }
  }

  if (msg.type === "remove-highlight") {
    removeHighlights();
  }
};
