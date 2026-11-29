// Run in the browser console on hq.bluluma.com while signed in. Cuts one pose sheet into 5 transparent WebP sprites.
async function cutSprites(name, upload = true) {
  const PROJECT = "https://uzdjwpkgldzhnoxjeyrw.supabase.co";
  const KEY = "sb_publishable_ifsg2zxajGqu19GsJ2X4RQ_KHBHGIvi";
  const img = new Image(); img.crossOrigin = "anonymous";
  img.src = `${PROJECT}/storage/v1/object/public/hq-office/sheets/${name}.png?t=${Date.now()}`;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W, H).data;
  const o = 4 * (3 * W + 3); const [br, bg, bb] = [d[o], d[o + 1], d[o + 2]];
  const fg = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) fg[p] = Math.abs(d[p * 4] - br) + Math.abs(d[p * 4 + 1] - bg) + Math.abs(d[p * 4 + 2] - bb) > 48 ? 1 : 0;
  const runs = (arr, gap) => { const r = []; let st = -1, last = -1; arr.forEach((v, i) => { if (v >= 1) { if (st < 0) st = i; else if (i - last > gap) { r.push([st, last]); st = i; } last = i; } }); if (st >= 0) r.push([st, last]); return r; };
  const rowc = Array.from({ length: H }, (_, y) => { let s = 0; for (let i = 0; i < W; i++) s += fg[y * W + i]; return s; });
  const lab = runs(rowc, 3).filter(([a, b]) => b - a < 45 && a > H * 0.55).pop(); // the text labels row
  const zoneEnd = lab ? lab[0] - 3 : H - 1;
  const cols = [0, 1, 2, 3, 4].map((i) => [Math.round((i * W) / 5), Math.round(((i + 1) * W) / 5) - 1]);
  const poses = ["idle", "working", "walking", "carrying", "waiting"]; const S = 0.62; const out = [];
  const tok = JSON.parse(localStorage.getItem("sb-uzdjwpkgldzhnoxjeyrw-auth-token")).access_token;
  for (let k = 0; k < 5; k++) {
    // x range: biggest blobs in this column, ignoring slivers of the neighbouring pose at the edges
    const [c0, c1] = cols[k]; const cs = [];
    for (let i = c0; i <= c1; i++) { let s = 0; for (let y = 0; y <= zoneEnd; y++) s += fg[y * W + i]; cs.push(s >= 3 ? s : 0); }
    const segs = []; let st = -1, last = -1, m = 0;
    cs.forEach((v, i) => { if (v) { if (st < 0) { st = i; m = 0; } else if (i - last > 3) { segs.push([st, last, m]); st = i; m = 0; } last = i; m += v; } });
    if (st >= 0) segs.push([st, last, m]);
    const tot = segs.reduce((t, s) => t + s[2], 0);
    const keep = segs.filter((s) => !((s[0] === 0 || s[1] === cs.length - 1) && s[2] < tot * 0.06));
    const x0 = c0 + Math.min(...keep.map((s) => s[0])), x1 = c0 + Math.max(...keep.map((s) => s[1]));
    let y0 = H, y1 = 0;
    for (let y = 0; y <= zoneEnd; y++) { let s = 0; for (let i = x0; i <= x1; i++) s += fg[y * W + i]; if (s >= 3) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const pad = 6, cx0 = Math.max(0, x0 - pad), cy0 = Math.max(0, y0 - pad), cx1 = Math.min(W - 1, x1 + pad), cy1 = Math.min(zoneEnd, y1 + pad);
    const cw = cx1 - cx0 + 1, ch = cy1 - cy0 + 1;
    const cc = document.createElement("canvas"); cc.width = cw; cc.height = ch; const cx = cc.getContext("2d");
    cx.drawImage(c, cx0, cy0, cw, ch, 0, 0, cw, ch);
    const id = cx.getImageData(0, 0, cw, ch), q = id.data;
    // flood-fill the background from the crop border, so dark faces inside the robot stay opaque
    const near = (p) => Math.abs(q[p * 4] - br) + Math.abs(q[p * 4 + 1] - bg) + Math.abs(q[p * 4 + 2] - bb) <= 70;
    const seen = new Uint8Array(cw * ch), stack = [];
    for (let i = 0; i < cw; i++) stack.push(i, (ch - 1) * cw + i);
    for (let y = 0; y < ch; y++) stack.push(y * cw, y * cw + cw - 1);
    while (stack.length) { const p = stack.pop(); if (seen[p] || !near(p)) continue; seen[p] = 1; const px = p % cw, py = (p / cw) | 0;
      if (px > 0) stack.push(p - 1); if (px < cw - 1) stack.push(p + 1); if (py > 0) stack.push(p - cw); if (py < ch - 1) stack.push(p + cw); }
    for (let p = 0; p < cw * ch; p++) { if (!seen[p]) continue; const px = p % cw, py = (p / cw) | 0; let n = 0;
      if (px > 0 && !seen[p - 1]) n++; if (px < cw - 1 && !seen[p + 1]) n++; if (py > 0 && !seen[p - cw]) n++; if (py < ch - 1 && !seen[p + cw]) n++;
      q[p * 4 + 3] = n ? Math.min(255, 60 * n) : 0; }
    cx.putImageData(id, 0, 0);
    const ow = Math.round(cw * S), oh = Math.round(ch * S);
    const oc = document.createElement("canvas"); oc.width = ow; oc.height = oh; const ox = oc.getContext("2d");
    ox.imageSmoothingQuality = "high"; ox.drawImage(cc, 0, 0, ow, oh);
    const blob = await new Promise((r) => oc.toBlob(r, "image/webp", 0.9));
    let status = null;
    if (upload) status = (await fetch(`${PROJECT}/storage/v1/object/hq-office/sprites/${name}/${poses[k]}.webp`, {
      method: "POST", headers: { Authorization: `Bearer ${tok}`, apikey: KEY, "Content-Type": "image/webp", "x-upsert": "true" }, body: blob })).status;
    out.push({ pose: poses[k], size: [ow, oh], status });
  }
  return out;
}
