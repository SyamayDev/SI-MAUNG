import { test } from "node:test";
import assert from "node:assert/strict";
import { micPermission, NativeRecognition, openAppSettings, requestMicPermission, speechPluginLoader, toResultEvent } from "./nativeSpeech.js";

/** A stand-in for the native Speech plugin: records calls and lets a test emit events. */
function fakePlugin() {
  const listeners = new Map();
  const fake = {
    calls: [],
    addListener: async (name, fn) => {
      listeners.set(name, [...(listeners.get(name) || []), fn]);
      return { remove: () => listeners.set(name, (listeners.get(name) || []).filter((f) => f !== fn)) };
    },
    emit: (name, data) => (listeners.get(name) || []).forEach((fn) => fn(data)),
    listenerCount: () => [...listeners.values()].reduce((n, l) => n + l.length, 0),
  };
  for (const m of ["start", "stop", "abort", "openSettings"]) fake[m] = async (opts) => fake.calls.push([m, opts]);
  fake.dialogResult = { text: "" };
  fake.dialog = async (opts) => {
    fake.calls.push(["dialog", opts]);
    if (fake.dialogResult instanceof Error) throw fake.dialogResult;
    return fake.dialogResult;
  };
  fake.checkPermissions = async () => ({ microphone: fake.mic });
  fake.requestPermissions = async () => ({ microphone: (fake.mic = "granted") });
  fake.mic = "prompt";
  // Like a Capacitor plugin proxy, it answers every property — `then` too, which must never be called.
  const proxy = new Proxy(fake, {
    get: (target, prop) => (prop in target ? target[prop] : prop === "then" ? () => assert.fail("plugin treated as a promise") : undefined),
  });
  speechPluginLoader.load = async () => ({ speech: proxy });
  speechPluginLoader.promise = null;
  return fake;
}

const tick = () => new Promise((r) => setTimeout(r, 0));

function record(rec) {
  const log = [];
  rec.onstart = () => log.push("start");
  rec.onresult = (e) => log.push(`${e.results[0].isFinal ? "final" : "interim"}:${e.results[0][0].transcript}`);
  rec.onerror = (e) => log.push(`error:${e.error}`);
  rec.onend = () => log.push("end");
  return log;
}

test("toResultEvent has the SpeechRecognitionEvent shape the hook reads", () => {
  const e = toResultEvent("beli kopi 20 ribu", true);
  assert.equal(e.results.length, 1);
  assert.equal(e.results[0].isFinal, true);
  assert.equal(e.results[0][0].transcript, "beli kopi 20 ribu");
});

test("a session delivers start → interim → final → end, and ignores other sessions' events", async () => {
  const p = fakePlugin();
  const rec = new NativeRecognition();
  const log = record(rec);
  rec.start();
  await tick();
  const [, opts] = p.calls.find(([m]) => m === "start");
  assert.equal(opts.lang, "id-ID");
  const token = opts.token;
  p.emit("start", { token });
  p.emit("partial", { token: "someone-else", text: "salah" });
  p.emit("partial", { token, text: "beli kopi" });
  p.emit("result", { token, text: "beli kopi 20 ribu" });
  p.emit("end", { token });
  p.emit("end", { token }); // duplicate end is ignored
  assert.deepEqual(log, ["start", "interim:beli kopi", "final:beli kopi 20 ribu", "end"]);
  assert.equal(p.listenerCount(), 0, "listeners are removed after the session ends");
});

test("errors are passed through with their Web Speech code, then end", async () => {
  const p = fakePlugin();
  const rec = new NativeRecognition();
  const log = record(rec);
  rec.start();
  await tick();
  const { token } = p.calls.find(([m]) => m === "start")[1];
  p.emit("error", { token, error: "not-allowed" });
  p.emit("end", { token });
  assert.deepEqual(log, ["error:not-allowed", "end"]);
});

test("abort right after start never opens the microphone", async () => {
  const p = fakePlugin();
  const rec = new NativeRecognition();
  const log = record(rec);
  rec.start();
  rec.abort();
  await tick();
  await tick();
  assert.equal(p.calls.some(([m]) => m === "start"), false);
  assert.deepEqual(log, []);
  assert.equal(p.listenerCount(), 0);
});

test("two sessions never see each other's events", async () => {
  const p = fakePlugin();
  const first = new NativeRecognition();
  const firstLog = record(first);
  first.start();
  await tick();
  first.abort();
  const second = new NativeRecognition();
  const secondLog = record(second);
  second.start();
  await tick();
  const starts = p.calls.filter(([m]) => m === "start").map(([, o]) => o.token);
  assert.equal(starts.length, 2);
  assert.notEqual(starts[0], starts[1]);
  p.emit("end", { token: starts[0] }); // late "end" of the aborted session
  p.emit("result", { token: starts[1], text: "gajian 3 juta" });
  p.emit("end", { token: starts[1] });
  assert.deepEqual(firstLog, []);
  assert.deepEqual(secondLog, ["final:gajian 3 juta", "end"]);
  assert.deepEqual(p.calls.find(([m]) => m === "abort")[1], { token: starts[0] });
});

test("stop asks the plugin to finish this session only", async () => {
  const p = fakePlugin();
  const rec = new NativeRecognition();
  record(rec);
  rec.start();
  await tick();
  rec.stop();
  await tick();
  const token = p.calls.find(([m]) => m === "start")[1].token;
  assert.deepEqual(p.calls.find(([m]) => m === "stop")[1], { token });
});

test("permission helpers reach the plugin without treating it as a promise", async () => {
  const fake = fakePlugin();
  assert.equal(await micPermission(), "prompt");
  assert.equal(await requestMicPermission(), "granted");
  assert.equal(await micPermission(), "granted");
  await openAppSettings();
  assert.deepEqual(fake.calls.at(-1)[0], "openSettings");
});

test("a refused background recogniser hands over to the system speech dialog", async () => {
  const fake = fakePlugin();
  fake.dialogResult = { text: "beli bensin lima puluh ribu" };
  const rec = new NativeRecognition();
  const log = record(rec);
  rec.start();
  await tick();
  await tick();
  const token = fake.calls.find((c) => c[0] === "start")[1].token;
  fake.emit("error", { token, error: "service-not-allowed" });
  fake.emit("end", { token }); // the native session's own end is ignored: the dialog owns the session now
  await tick();
  await tick();
  assert.deepEqual(log, ["start", "final:beli bensin lima puluh ribu", "end"]);
  assert.equal(fake.calls.find((c) => c[0] === "dialog")[1].lang, "id-ID");
});

test("dialog cancelled → ends quietly; no speech app at all → the original error", async () => {
  let fake = fakePlugin();
  let rec = new NativeRecognition();
  let log = record(rec);
  rec.start();
  await tick();
  await tick();
  let token = fake.calls.find((c) => c[0] === "start")[1].token;
  fake.emit("error", { token, error: "unavailable" });
  await tick();
  await tick();
  assert.deepEqual(log, ["start", "end"]);

  fake = fakePlugin();
  fake.dialogResult = new Error("no activity");
  rec = new NativeRecognition();
  log = record(rec);
  rec.start();
  await tick();
  await tick();
  token = fake.calls.find((c) => c[0] === "start")[1].token;
  fake.emit("error", { token, error: "unavailable" });
  await tick();
  await tick();
  assert.deepEqual(log, ["error:unavailable", "end"]);
});

test("ordinary errors (no speech, network) are not sent to the dialog", async () => {
  const fake = fakePlugin();
  const rec = new NativeRecognition();
  const log = record(rec);
  rec.start();
  await tick();
  await tick();
  const token = fake.calls.find((c) => c[0] === "start")[1].token;
  fake.emit("error", { token, error: "no-speech" });
  fake.emit("end", { token });
  await tick();
  assert.deepEqual(log, ["error:no-speech", "end"]);
  assert.equal(fake.calls.some((c) => c[0] === "dialog"), false);
});
