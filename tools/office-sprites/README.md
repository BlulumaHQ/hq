# HQ 互動辦公室 sprites

60 transparent WebP sprites (12 robots x 5 poses: idle, working, walking, carrying, waiting) live in
Supabase Storage, bucket `hq-office`, path `sprites/<station>/<pose>.webp` (public read, upload = Sony's login only).
The app reads them through `spriteUrl()` in `src/data/office.ts`; sizes are listed per station in `STATIONS`.

Source art: ElevenLabs creative flow `DGGC2OWyjYtOzed1Etfp`, one 1280x720 pose sheet per robot on navy `#0F1527`.
Full-size sheets were copied to `hq-office/sheets/<station>.png` by the owner-only edge function `hq-office-fetch-sheet`.

## Swapping a robot's look
1. Make a new 1280x720 pose sheet (5 poses in one row, labels underneath, navy background).
2. Upload it as `hq-office/sheets/<station>.png` (Supabase dashboard or the edge function).
3. Open hq.bluluma.com signed in, paste `cut-sprites.js` into the browser console, run `await cutSprites("<station>")`.
   It cuts the 5 poses, removes the background, uploads `sprites/<station>/*.webp` and prints the new sizes.
4. Put the printed sizes into that station's `size` in `src/data/office.ts` and bump `SPRITE_VERSION`.
