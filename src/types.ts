// 플러그인 메시지 타입 정의
export interface PluginMessage {
  type: "calculate-coverage" | "highlight-nodes" | "remove-highlight";
}

export interface CoverageResultMessage {
  type: "coverage-result";
  data: {
    totalArea: number;
    designSystemArea: number;
    coverage: number;
    designSystemNodeCount: number;
    nonDesignSystemNodeCount: number;
    designSystemElements: DesignSystemElement[];
    nonDesignSystemElements: NonDesignSystemElement[];
    frameInfo: FrameInfo;
  };
}

// 프레임 정보
export interface FrameInfo {
  width: number;
  height: number;
  x: number;
  y: number;
}

// 디자인 시스템 요소 정보
export interface DesignSystemElement {
  id: string;
  name: string;
  width: number;
  height: number;
  area: number;
  x: number;
  y: number;
  children?: DesignSystemElement[];
}

// 비디자인 시스템 요소 정보
export interface NonDesignSystemElement {
  id: string;
  name: string;
  width: number;
  height: number;
  area: number;
  x: number;
  y: number;
  isFrame: boolean;
  isTopLevelFrame: boolean;
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export type UIMessage = CoverageResultMessage | ErrorMessage;
