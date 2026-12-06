import type { DiagramSnapshot, PendingInvocation } from "./protocol";
import { responseQuestion } from "./response-question.ts";

export function readableValue(value: unknown): unknown {
  // Strings can contain JSON, including a historically double-encoded request.
  // Decode for display only. The exact original is retained by the runtime.
  for (let i = 0; i < 3 && typeof value === "string"; i++) {
    try { value = JSON.parse(value); } catch { break; }
  }
  return value;
}
export function prettyValue(value: unknown): string {
  const decoded = readableValue(value);
  return typeof decoded === "string" ? decoded : JSON.stringify(decoded, null, 2) ?? "—";
}
export function exclusiveOutputs(invocation: PendingInvocation): string[] | null {
  const text = invocation.contract.trim().replace(/^\(\s*([^()]*)\s*\)$/, "$1").trim();
  if (!/^[\w.]+(?:\s*\|\s*[\w.]+)+$/.test(text)) return null;
  const names = text.split("|").map(s => s.trim());
  return names.every(name => Object.hasOwn(invocation.allowed_effects, name)) ? names : null;
}
export function fieldLabel(port: string): string {
  const name = port.split(".").at(-1) || port;
  return name.replace(/[_-]/g, " ").replace(/^./, c => c.toUpperCase());
}
export function responseGuide(invocation: PendingInvocation, snapshot?: DiagramSnapshot | null) {
  const prompt = invocation.prompt.trim();
  const fields = Object.keys(invocation.allowed_effects);
  const question = responseQuestion(prompt);
  const singleNumber = fields.length === 1 && ["int", "float"].includes(invocation.allowed_effects[fields[0]]);
  const stepTitle = snapshot?.reactions.find(step =>
    step.name === invocation.reaction || step.id === invocation.reaction)?.title?.trim();
  const direct = Boolean(question || singleNumber);
  const details = question?.details ?? prompt;
  const showFullInstructions = !direct || details.length > 320;
  const summary = showFullInstructions ? details.split(/\n|(?<=[.!?])\s/)[0].trim() : details;
  return {
    title: question?.title || stepTitle || (fields.length === 1 ? `Provide ${fieldLabel(fields[0]).toLowerCase()}` : "Submit a response"),
    summary: !showFullInstructions || summary.length <= 220 ? summary : "See Full instructions below.",
    showFullInstructions,
    instructions: direct ? [] : ["Complete this manual step using the full instructions below.", "Return here and submit the requested result, or describe what prevents completion."],
    next: direct ? "" : "Submitting completes this step. The workflow continues along the selected output connection.",
  };
}
