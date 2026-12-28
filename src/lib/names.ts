/**
 * Nama sapaan singkat: nama panggilan bila ada; selain itu gelar depan (mis. "Dr.", "Dra.", "Prof.")
 * + nama depan, tanpa gelar belakang. "Dr. Arif Wicaksono, M.Kom." → "Dr. Arif".
 */
export function greetingName(fullName: string, nickname?: string | null): string {
  const nick = nickname?.trim();
  if (nick) return nick;
  const [base = ""] = fullName.split(",");
  const words = base.trim().split(/\s+/).filter(Boolean);
  const titles: string[] = [];
  while (words.length > 1 && /\.$/.test(words[0] ?? "")) titles.push(words.shift() ?? "");
  const first = words[0] ?? fullName.trim();
  return [...titles, first].join(" ");
}
