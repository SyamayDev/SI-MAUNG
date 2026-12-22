/** Minimal WAV I/O (PCM 16-bit / 24-bit / float32 in, float32 or PCM16/24 out). */
import { readFileSync, writeFileSync } from "node:fs";

export function readWav(file) {
  const buf = readFileSync(file);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error(`${file}: bukan WAV`);
  let off = 12;
  let fmt = null;
  let data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") fmt = { format: buf.readUInt16LE(off + 8), channels: buf.readUInt16LE(off + 10), sampleRate: buf.readUInt32LE(off + 12), bits: buf.readUInt16LE(off + 22) };
    if (id === "data") data = buf.subarray(off + 8, off + 8 + size);
    off += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error(`${file}: chunk fmt/data hilang`);
  const { channels, bits } = fmt;
  const isFloat = fmt.format === 3 || (fmt.format === 0xfffe && bits === 32);
  const bytes = bits / 8;
  const frames = Math.floor(data.length / (bytes * channels));
  const out = Array.from({ length: channels }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const p = (i * channels + c) * bytes;
      let v;
      if (isFloat) v = data.readFloatLE(p);
      else if (bits === 16) v = data.readInt16LE(p) / 32768;
      else if (bits === 24) v = (data.readIntLE(p, 3)) / 8388608;
      else if (bits === 32) v = data.readInt32LE(p) / 2147483648;
      else throw new Error(`bit depth ${bits} tidak didukung`);
      out[c][i] = v;
    }
  }
  return { sampleRate: fmt.sampleRate, channels: out };
}

/** channels: Float32Array[]; bits: 16 | 24 | 32 (float). */
export function writeWav(file, channels, sampleRate, bits = 24) {
  const n = channels[0].length;
  const ch = channels.length;
  const bytes = bits / 8;
  const dataSize = n * ch * bytes;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(bits === 32 ? 3 : 1, 20);
  buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * ch * bytes, 28);
  buf.writeUInt16LE(ch * bytes, 32);
  buf.writeUInt16LE(bits, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataSize, 40);
  let p = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      if (bits === 32) buf.writeFloatLE(channels[c][i], p);
      else if (bits === 24) buf.writeIntLE(Math.round(v * 8388607), p, 3);
      else buf.writeInt16LE(Math.round(v * 32767), p);
      p += bytes;
    }
  }
  writeFileSync(file, buf);
}

export const peak = (chs) => chs.reduce((m, c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0);
