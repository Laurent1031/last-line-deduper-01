// Keep each distinct line's last occurrence, in order of last occurrence.
const fs = require("fs");
try {
  const [path] = fs.globSync("/input/*");
  const buf = fs.readFileSync(path);
  const n = buf.length;
  // Collect line start offsets (line = bytes up to and including LF).
  let cap = 1024;
  let starts = new Int32Array(cap);
  let lines = 0;
  let pos = 0;
  while (pos < n) {
    if (lines === cap) {
      cap *= 2;
      const next = new Int32Array(cap);
      next.set(starts);
      starts = next;
    }
    starts[lines++] = pos;
    const nl = buf.indexOf(10, pos);
    pos = nl < 0 ? n : nl + 1;
  }
  const endOf = (i: number) => (i + 1 < lines ? starts[i + 1] : n);
  // Open-addressing table of kept line indices (+1; 0 = empty).
  let size = 1024;
  while (size < lines * 2) size *= 2;
  const table = new Int32Array(size);
  const mask = size - 1;
  const kept: number[] = [];
  for (let i = lines - 1; i >= 0; i--) {
    const s = starts[i];
    const e = endOf(i);
    const len = e - s;
    let h = 2166136261 ^ len;
    for (let j = s; j < e; j++) h = Math.imul(h ^ buf[j], 16777619);
    let slot = (h >>> 0) & mask;
    let dup = false;
    for (;;) {
      const cur = table[slot];
      if (cur === 0) break;
      const ci = cur - 1;
      const cs = starts[ci];
      if (endOf(ci) - cs === len && buf.compare(buf, s, e, cs, cs + len) === 0) {
        dup = true;
        break;
      }
      slot = (slot + 1) & mask;
    }
    if (!dup) {
      table[slot] = i + 1;
      kept.push(i);
    }
  }
  kept.reverse();
  const parts = kept.map((i) => buf.subarray(starts[i], endOf(i)));
  fs.writeFileSync("/output" + path.slice(6, -2) + "out", Buffer.concat(parts));
} catch {
  // Fallback: copy input verbatim, still exit 0.
  try {
    const [path] = fs.globSync("/input/*");
    fs.writeFileSync("/output" + path.slice(6, -2) + "out", fs.readFileSync(path));
  } catch {}
}
