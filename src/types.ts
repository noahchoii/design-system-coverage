// 플러그인 메시지 타입 정의
export interface PluginMessage {
  type: 'calculate-coverage' | 'highlight-nodes' | 'remove-highlight';
}

export interface CoverageResultMessage {
  type: 'coverage-result';
  data: {
    // 요소 개수 기반 데이터
    totalElementCount: number;
    designSystemElementCount: number;
    nonDesignSystemElementCount: number;
    elementBasedCoverage: number;

    designSystemElements: DesignSystemElement[];
    nonDesignSystemElements: NonDesignSystemElement[];
    frameInfo: FrameInfo;
  };
} // 프레임 정보
export interface FrameInfo {
  width: number;
  height: number;
  x: number;
  y: number;
}

// 디자인 시스템 컴포넌트 정보
export interface DesignSystemElement {
  id: string;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  children?: DesignSystemElement[];
}

// 비디자인 시스템 컴포넌트 정보
export interface NonDesignSystemElement {
  id: string;
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  isFrame: boolean;
  isTopLevelFrame: boolean;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export interface ResetMessage {
  type: 'reset';
  message: string;
}

export type UIMessage = CoverageResultMessage | ErrorMessage | ResetMessage;
