import type { DemoEvent, UIAction } from "@/types/domain";

export function actionsToEvent(actions: UIAction[]): DemoEvent {
  return { type: "APPLY_AI_ACTIONS", actions };
}
