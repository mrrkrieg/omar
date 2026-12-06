/** The execution prompt is already interpolated by the runtime. Keep its wording. */
export function responseQuestion(prompt: string) {
  const text = prompt.trim();
  const lead = text.split(/\r?\n|(?<=[.!?])\s/)[0].trim();
  if (!lead.endsWith("?") || lead.length > 220) return null;
  return { title: lead, details: text.slice(lead.length).trim() };
}
