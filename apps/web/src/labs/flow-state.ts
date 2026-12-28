/** Pure state machine of the automation demo. Pause sources: manual button and hover/focus hold. */
export interface FlowState {
  index: number;
  paused: boolean;
  held: boolean;
}

export type FlowAction =
  | { type: 'tick'; total: number }
  | { type: 'select'; index: number }
  | { type: 'toggle' }
  | { type: 'hold'; value: boolean };

export const FLOW_INITIAL: FlowState = { index: 0, paused: false, held: false };

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'tick':
      return { ...state, index: (state.index + 1) % action.total };
    case 'select':
      return { ...state, index: action.index };
    case 'toggle':
      return { ...state, paused: !state.paused };
    case 'hold':
      return state.held === action.value ? state : { ...state, held: action.value };
  }
}

export const isAdvancing = (s: FlowState, motionPaused: boolean) => !motionPaused && !s.paused && !s.held;
