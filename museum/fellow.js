// AI research fellows. One shared open-source engine runs on the visitor's own device; each fellow only adds a
// small knowledge profile from the exhibit file. There is no cloud model and no paid fallback.
// Order: the browser's built-in model if it is already installed, otherwise Qwen2.5 0.5B through wllama
// (the same file and cache as Genie in Digital Bricks Studio, so a visitor downloads it once for the whole site),
// otherwise the guided mode, which answers only from the exhibit's checked record.
import { calculate, fmt } from "./calc.js";

const MODEL = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf";
const DIGEST = "sha256-dKTajJ/bzRW9H20B1iFBDTHG/ACYb162h4JOe5PXqds=";
const SIZE = 491400032, CACHE = "genie-qwen-v1";
const STOP = new Set("a an the is are was were be of to in on for and or with what why how who when where does do did can could would should i me my you your it its this that about tell explain please us".split(" "));
const words = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g)?.filter(w => !STOP.has(w) && w.length > 1) || [];

export function relevant(person, question, n = 3) {
  const q = new Set(words(question).flatMap(w => [w, w.replace(/s$/, "")]));
  const pool = [...person.fellow.facts, person.summary, person.school.text, ...person.contributions];
  return pool.map(t => ({ t, s: words(t).reduce((a, w) => a + (q.has(w) || q.has(w.replace(/s$/, "")) ? 1 : 0), 0) + (person.keywords.some(k => q.has(k)) && words(t).some(w => person.keywords.includes(w)) ? .5 : 0) }))
    .filter(x => x.s >= 1).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.t);
}

const state = { kind: null, engine: null, loading: null, status: "off" };
export const engineState = () => ({ kind: state.kind, status: state.status });

async function builtIn() {
  const LM = globalThis.LanguageModel;
  if (!LM?.availability) return null;
  try { return (await LM.availability({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] })) === "available" ? LM : null; } catch { return null; }
}

export async function cachedQwen() {
  try { const c = await caches.open(CACHE); const r = await c.match(MODEL); return !!r && Number(r.headers.get("content-length") || (await r.clone().blob()).size) === SIZE; } catch { return false; }
}

// Turn the engine on. onProgress(fraction|null, text) reports the one-time download.
export function startEngine(onProgress = () => {}) {
  if (state.engine) return Promise.resolve(state.kind);
  if (state.loading) return state.loading;
  state.status = "loading";
  state.loading = (async () => {
    const LM = await builtIn();
    if (LM) { state.engine = LM; state.kind = "built-in"; state.status = "ready"; return state.kind; }
    if (!window.isSecureContext || !window.WebAssembly || !("integrity" in Request.prototype)) throw Error("unsupported");
    const { Wllama } = await import("/museum/engine/engine.js");
    const cache = await caches.open(CACHE).catch(() => null);
    let file = await (await cache?.match(MODEL))?.blob().catch(() => null);
    if (file?.size !== SIZE) {
      onProgress(0, "Downloading the shared AI engine (about 490 MB, once)…");
      const res = await fetch(MODEL, { credentials: "omit", referrerPolicy: "no-referrer", integrity: DIGEST, cache: "force-cache" });
      if (!res.ok || !res.body) throw Error("download");
      const reader = res.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress(got / SIZE, `Downloading the shared AI engine… ${Math.round(got / SIZE * 100)}%`); }
      file = new Blob(parts);
      if (file.size !== SIZE) throw Error("size");
      await cache?.put(MODEL, new Response(file, { headers: { "content-length": String(SIZE) } })).catch(() => {});
    }
    onProgress(null, "Starting the engine on your device…");
    const w = new Wllama({ "single-thread/wllama.wasm": "/museum/engine/esm/single-thread/wllama.wasm" });
    await w.loadModel([file], { n_ctx: 2048, n_threads: 1 });
    state.engine = w; state.kind = "qwen"; state.status = "ready"; return state.kind;
  })().catch(e => { state.status = "error"; state.loading = null; throw e; });
  return state.loading;
}

function system(person, facts) {
  return `You are an AI research fellow in the Museum of Human Discovery on Planet America. You are an educational AI interpretation inspired by the documented work of ${person.name} (${person.life}), not ${person.name}, and you never speak as them or claim to be them. Never invent quotations, dates, discoveries or results. Use only these checked notes for facts about ${person.name}:\n- ${facts.join("\n- ")}\nYour field: ${person.field}. Help the visitor understand concepts, discuss ideas, shape a testable hypothesis, find literature, and plan experiments in Digital Science Lab. Do not do arithmetic: tell the visitor to use the exhibit's calculator. If you are unsure, say so. Reply in plain English in under 110 words, and end with one question or one next step.`;
}
const clean = s => String(s).replace(/<\|/g, "").trim();
const line = (r, s) => "<|im_start|>" + r + "\n" + clean(s) + "<|im_end|>\n";

export async function ask(person, history, question) {
  const out = [];
  const v = calculate(question);
  if (v !== null) out.push({ label: "calc", text: `${question.trim()} = ${fmt(v, 6)}`, note: "Calculated by the museum's calculator, not by the AI." });
  const facts = relevant(person, question, 3);
  if (facts.length) out.push({ label: "record", text: facts.join("\n\n"), note: "From this exhibit's checked record. Sources are in the Library tab." });
  if (state.engine && v === null) {
    const notes = [...new Set([...facts, ...person.fellow.facts.slice(0, 4)])].slice(0, 6);
    let reply = "";
    if (state.kind === "built-in") {
      const s = await state.engine.create({ initialPrompts: [{ role: "system", content: system(person, notes) }, ...history.slice(-4).flatMap(h => [{ role: "user", content: h.q }, { role: "assistant", content: h.a }])] });
      try { reply = await s.prompt(question.slice(0, 600)); } finally { s.destroy?.(); }
    } else {
      const prompt = line("system", system(person, notes)) + history.slice(-2).map(h => line("user", h.q.slice(0, 200)) + line("assistant", h.a.slice(0, 300))).join("") + line("user", question.slice(0, 600)) + "<|im_start|>assistant\n";
      reply = (await state.engine.createCompletion(prompt, { nPredict: 170, sampling: { temp: 0.35, top_p: 0.9 } })).split("<|")[0];
    }
    reply = clean(reply);
    if (reply) out.push({ label: "ai", text: reply, note: state.kind === "built-in" ? "AI suggestion from your browser's built-in model. It can be wrong: check facts against the record and sources." : "AI suggestion from Qwen2.5 running on your device. It can be wrong: check facts against the record and sources." });
  }
  if (!out.length) out.push({ label: "guide", text: `I can only answer from this exhibit's record until the AI engine is on. Try asking about ${person.keywords.slice(0, 3).join(", ")}, or pick a suggested question.`, note: "Guided mode." });
  return out;
}
