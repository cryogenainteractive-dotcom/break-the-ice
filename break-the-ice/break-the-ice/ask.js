// Pollinations is the only backend. The player signs in and pays from their own balance.
import { MODEL, refused, verdict } from "./rules.js";

const connect = document.querySelector("polli-connect");
export const connected = () => Boolean(connect.apiKey);
export const onConnect = (run) => connect.addEventListener("change", run);

export async function judge(messages) {
  const answer = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${connect.apiKey}` },
    body: JSON.stringify({ model: MODEL, messages, response_format: { type: "json_object" } }),
    signal: AbortSignal.timeout(45000),
  });
  if (answer.status === 400) return refused; // the provider's content filter
  if (answer.status === 401) throw new Error("Your Pollinations sign-in has expired. Connect again, then send your line.");
  if (answer.status === 402) throw new Error("Your Pollinations credit or this game's budget has run out. Add credit, or connect again with a new budget.");
  if (!answer.ok) throw new Error("The judge didn't answer. Your line wasn't used, so send it again.");
  const { choices } = await answer.json();
  const text = choices[0].message.content || "";
  return text.includes("{") ? verdict(text) : refused;
}
