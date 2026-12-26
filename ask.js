// Pollinations is the only backend. The player signs in and pays from their own balance.
import { MODEL, NotJudged, verdict } from "./rules.js";

const connect = document.querySelector("polli-connect");
export const connected = () => Boolean(connect.apiKey);
export const onConnect = (run) => connect.addEventListener("change", run);

const problems = {
  400: "The judge couldn't take that line. It didn't cost a turn, so send it again or try other words.",
  401: "Your Pollinations sign-in has expired. Connect again, then send your line. It didn't cost a turn.",
  402: "Your Pollinations credit or this game's budget has run out. Add credit, or connect again with a new budget. Your line didn't cost a turn.",
};
const failed = "The judge didn't answer. Your line didn't cost a turn, so send it again.";

// Returns a complete judgement or throws NotJudged. A failure is never turned into a score.
export async function judge(messages) {
  let answer, text;
  try {
    answer = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${connect.apiKey}` },
      body: JSON.stringify({ model: MODEL, messages, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(45000),
    });
    if (answer.ok) text = (await answer.json()).choices[0].message.content;
  } catch (error) {
    throw new NotJudged(error.name === "TimeoutError" ? "The judge took too long. Your line didn't cost a turn, so send it again." : failed);
  }
  if (!answer.ok) throw new NotJudged(problems[answer.status] || failed);
  return verdict(text || "");
}
