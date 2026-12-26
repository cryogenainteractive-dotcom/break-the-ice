import { connected, judge, onConnect } from "./ask.js";
import { makeIce } from "./ice.js";
import { people } from "./people.js";
import { degrees, LINES, messages, NotJudged, START } from "./rules.js";
import { play, soundOn, startSound, toggleSound } from "./sound.js";

const $ = (id) => document.getElementById(id);
const page = document.body;
const ice = makeIce($("ice"));
const best = JSON.parse(localStorage.getItem("ice-best") || "{}"); // id → fewest lines
let person, temp, said, round = 0;

const thaw = () => Math.min(1, Math.max(0, (temp - START) / -START));

function list() {
  $("people").replaceChildren(...people.map((p) => {
    const button = document.createElement("button"), face = new Image(), name = document.createElement("span"), note = document.createElement("small");
    button.type = "button";
    face.src = `img/${p.id}-face.webp`;
    face.alt = "";
    name.textContent = p.name;
    note.textContent = best[p.id] ? `Free in ${best[p.id]}` : "Frozen";
    button.classList.toggle("free", Boolean(best[p.id]));
    button.append(face, name, note);
    button.onclick = () => begin(p);
    return button;
  }));
}

function showTemp() {
  $("degrees").textContent = `${temp}°`;
  $("temp").style.setProperty("--year", Math.round(1979 + thaw() * 60));
  $("left").textContent = `${LINES - said.length} of ${LINES} lines left. They break free at 0°.`;
}

function fit() {
  const wide = innerWidth >= 900;
  ice.fit({ left: wide ? innerWidth * 0.44 : 0, top: wide ? 24 : 64, bottom: wide ? 0 : $("dock").offsetHeight - 20 });
}

async function begin(p) {
  startSound();
  round++;
  person = p; temp = START; said = [];
  page.dataset.view = "round";
  page.dataset.turn = "new";
  $("name").textContent = p.name;
  $("job").textContent = p.job;
  $("bio").textContent = p.bio;
  $("problem").textContent = $("result").textContent = "";
  $("line").value = sessionStorage.getItem("ice-line") || "";
  sessionStorage.setItem("ice-person", p.id);
  scrollTo(0, 0);
  showTemp();
  fit();
  await ice.show(`img/${p.id}.webp`, 0).catch(() => {});
}

function home() {
  round++;
  sessionStorage.removeItem("ice-person");
  page.dataset.view = "start";
  list();
  fit();
  ice.show("img/gunnar.webp", 0.04).catch(() => {});
}

function finish(won) {
  page.dataset.turn = "over";
  $("reply").textContent = won ? person.free : `${$("reply").textContent} …`;
  $("result").textContent = won
    ? `${person.name} is free! You needed ${said.length} ${said.length === 1 ? "line" : "lines"}. The soft spot: ${person.secret}`
    : `Out of lines, and ${person.name} is still frozen at ${temp}°. Look for something only they would care about.`;
  $("name").textContent = won ? `${person.name} is free` : person.name;
  if (won) {
    best[person.id] = Math.min(best[person.id] || LINES, said.length);
    localStorage.setItem("ice-best", JSON.stringify(best));
  }
  setTimeout(() => play(won ? "free" : "lost"), won ? 250 : 900);
}

$("say").onsubmit = async (event) => {
  event.preventDefault();
  const line = $("line").value.trim();
  if (!line || "busy" in page.dataset) return;
  sessionStorage.setItem("ice-line", line); // signing in reloads the page
  if (!connected()) {
    $("problem").textContent = "Press “Sign in to play” at the top first. Your line will still be here.";
    return fit();
  }
  startSound();
  const mine = round;
  page.dataset.busy = "";
  $("send").disabled = true;
  $("problem").textContent = "";
  try {
    const v = await judge(messages(person, line, said));
    if (mine !== round) return;
    const change = degrees(v, said.some((old) => old.toLowerCase() === line.toLowerCase()));
    said.push(line);
    temp = Math.min(0, temp + change);
    sessionStorage.removeItem("ice-line");
    $("line").value = "";
    $("reply").textContent = v.reply;
    $("why").textContent = `${change > 0 ? "+" : ""}${change}°. ${v.why}`;
    for (const k of ["kind", "personal", "fresh"]) {
      $(k).style.setProperty("--n", v[k]);
      $(k).textContent = "";
      $(k).setAttribute("aria-label", `${v[k]} of 5`);
    }
    page.dataset.turn = "judged";
    showTemp();
    ice.set(thaw(), Math.max(0, START - temp) / 15, 1);
    play(change > 0 ? "melt" : "freeze", change);
    if (temp >= 0) finish(true);
    else if (said.length === LINES) finish(false);
  } catch (error) {
    if (mine === round) $("problem").textContent = error instanceof NotJudged ? error.message : "Something went wrong. Send your line again.";
  } finally {
    delete page.dataset.busy;
    $("send").disabled = false;
    fit();
  }
};

$("line").onkeydown = (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); $("say").requestSubmit(); }
};
$("home").onclick = $("next").onclick = home;
$("again").onclick = () => begin(person);
$("share").onclick = async () => {
  const won = temp >= 0;
  const text = `Break the Ice: ${won ? `I thawed ${person.name} in ${said.length} of ${LINES} lines` : `${person.name} is still frozen at ${temp}°`}. Can you do better? ${location.href.split(/[?#]/)[0]}`;
  try { await navigator.clipboard.writeText(text); $("share").textContent = "Copied"; } catch { $("share").textContent = "Copying is blocked here"; }
  setTimeout(() => { $("share").textContent = "Copy my result"; }, 2000);
};
const showSound = () => { $("sound").setAttribute("aria-pressed", soundOn()); };
$("sound").onclick = () => { toggleSound(); showSound(); };
onConnect(() => { if (connected()) $("problem").textContent = ""; });
new ResizeObserver(fit).observe($("dock"));
addEventListener("resize", fit);

showSound();
const back = people.find((p) => p.id === sessionStorage.getItem("ice-person"));
if (back) { list(); begin(back); } else home();
