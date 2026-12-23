import type { MessageKey } from "@/lib/i18n/messages";

/** How a group's min/max reads to a person: "Pick one", "Optional, up to 3", "Pick 1–2". */
export const ruleKey = (group: { min: number; max: number }): MessageKey => {
  if (group.min === 1 && group.max === 1) return "menuEditor.ruleOne";
  if (group.min === 0) return "menuEditor.ruleUpTo";
  return "menuEditor.ruleBetween";
};
