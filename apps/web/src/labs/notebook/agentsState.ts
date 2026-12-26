import { AGENT_SCREEN } from '../../content/labs';

/** Seconds one agent spends on one task: 80% working, 20% delivered. */
export const TASK_SECONDS = 3.6;
const WORK = 0.8;

export interface AgentView {
  name: string;
  task: string;
  /** Work on the current task, 0..1. */
  progress: number;
  done: boolean;
  steps: readonly string[];
  /** Index of the step under way; steps.length once delivered. */
  step: number;
}

export interface Handoff {
  from: number;
  to: number;
  task: string;
  /** Way from one agent to the next, 0..1. */
  k: number;
}

export interface AgentsState {
  agents: AgentView[];
  handoffs: Handoff[];
  /** 1 when a task has just been finished, decaying to 0. */
  pulse: number;
}

/**
 * The illustrative pipeline at `t` seconds. Agent i runs 1/count of a task behind agent i - 1 and picks up the task
 * that one delivered, so every agent is always busy. `count` is 2 on small screens.
 */
export function agentsState(t: number, count: number = AGENT_SCREEN.agents.length): AgentsState {
  const tasks = AGENT_SCREEN.tasks;
  // A head start, so no agent sits before its first task at t = 0.
  const base = Math.max(0, t) / TASK_SECONDS + 1;
  const taskName = (n: number) => tasks[((n % tasks.length) + tasks.length) % tasks.length]!;
  const handoffs: Handoff[] = [];
  let since = Infinity;

  const agents = AGENT_SCREEN.agents.slice(0, count).map((agent, i): AgentView => {
    const phase = base - i / count;
    const n = Math.floor(phase);
    const f = phase - n;
    const done = f >= WORK;
    const progress = done ? 1 : f / WORK;
    since = Math.min(since, (done ? f - WORK : f + 1 - WORK) * TASK_SECONDS);
    // Arrives before the next delivery, so two tasks are never in the air over each other.
    const travel = 1 / count;
    const gone = (done ? f - WORK : f + 1 - WORK) / travel;
    if (i < count - 1 && gone < 1) handoffs.push({ from: i, to: i + 1, task: taskName((done ? n : n - 1) - i), k: gone });
    return {
      name: agent.name,
      task: taskName(n - i),
      progress,
      done,
      steps: agent.steps,
      step: done ? agent.steps.length : Math.floor(progress * agent.steps.length),
    };
  });

  return { agents, handoffs, pulse: Math.exp(-since * 3) };
}
