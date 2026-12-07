import { useEffect, useState } from "react";

/**
 * Robot sprites were cut out by AI background removal, which left see-through
 * pixels INSIDE some robots (faces/visors, body shading). When one robot walks
 * past another you could see the robot behind through its face.
 *
 * This makes every pixel inside a sprite's outline fully opaque (the outer
 * anti-aliased edge is kept), filling empty pixels with the nearest real
 * colour. Done once per URL in the browser and cached as a blob URL, so it
 * works for the local back/turn sprites and the Storage pose sprites alike.
 */
const cache = new Map<string, Promise<string>>();

function solidify(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onerror = () => resolve(src);
    img.onload = () => {
      try {
        const w = img.naturalWidth,
          h = img.naturalHeight;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx || !w || !h) return resolve(src);
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, w, h);
        const px = d.data;
        const n = w * h;
        // 1. outside = transparent pixels reachable from the border
        const outside = new Uint8Array(n);
        const stack: number[] = [];
        const v = (j: number) => px[j] ?? 0;
        const solid = (i: number) => v(i * 4 + 3) > 40;
        for (let x = 0; x < w; x++) {
          stack.push(x, (h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
          stack.push(y * w, y * w + w - 1);
        }
        while (stack.length) {
          const i = stack.pop() as number;
          if (outside[i] || solid(i)) continue;
          outside[i] = 1;
          const x = i % w,
            y = (i / w) | 0;
          if (x > 0) stack.push(i - 1);
          if (x < w - 1) stack.push(i + 1);
          if (y > 0) stack.push(i - w);
          if (y < h - 1) stack.push(i + w);
        }
        // 2. interior pixels (not outside, and not touching outside) become opaque
        const isEdge = (i: number) => {
          const x = i % w,
            y = (i / w) | 0;
          return (
            (x > 0 && outside[i - 1]) ||
            (x < w - 1 && outside[i + 1]) ||
            (y > 0 && outside[i - w]) ||
            (y < h - 1 && outside[i + w])
          );
        };
        const empty: number[] = [];
        for (let i = 0; i < n; i++) {
          if (outside[i] || isEdge(i)) continue;
          if (v(i * 4 + 3) < 40) empty.push(i);
          else px[i * 4 + 3] = 255;
        }
        // 3. fill empty interior pixels with neighbouring colour (grow inward)
        let todo = empty;
        for (let pass = 0; pass < 60 && todo.length; pass++) {
          const next: number[] = [];
          const done: [number, number, number, number][] = [];
          for (const i of todo) {
            let r = 0,
              g = 0,
              b = 0,
              k = 0;
            for (const j of [i - 1, i + 1, i - w, i + w]) {
              if (j < 0 || j >= n || outside[j] || v(j * 4 + 3) < 255) continue;
              r += v(j * 4);
              g += v(j * 4 + 1);
              b += v(j * 4 + 2);
              k++;
            }
            if (k) done.push([i, r / k, g / k, b / k]);
            else next.push(i);
          }
          for (const [i, r, g, b] of done) {
            px[i * 4] = r;
            px[i * 4 + 1] = g;
            px[i * 4 + 2] = b;
            px[i * 4 + 3] = 255;
          }
          if (!done.length) break;
          todo = next;
        }
        ctx.putImageData(d, 0, 0);
        c.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : src), "image/webp", 0.95);
      } catch {
        resolve(src); // e.g. canvas tainted — fall back to the original
      }
    };
    img.src = src;
  });
}

export function solidSprite(src: string) {
  let p = cache.get(src);
  if (!p) {
    p = solidify(src);
    cache.set(src, p);
  }
  return p;
}

/** Returns a see-through-free version of a sprite URL (original until ready). */
export function useSolidSprite(src: string) {
  const [out, setOut] = useState(src);
  useEffect(() => {
    let live = true;
    setOut(src);
    solidSprite(src).then((u) => {
      if (live) setOut(u);
    });
    return () => {
      live = false;
    };
  }, [src]);
  return out;
}
