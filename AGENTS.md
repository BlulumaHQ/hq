<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep authenticated dashboard data in the browser-only Query hooks in the data store; external RLS enforces access and no server loader should query this client.
- Use client-only route guards and a single root auth subscriber for the external Auth session; clear private Query caches on sign-out.

- Keep task-view grouping and recent-activity ranking in browser-safe data helpers; the shared store exposes results so views and tests use identical rules.

## HQ house rules (Sony)

- HQ 3.0 layout (Dec 4 2026): desktop = top bar with grouped dropdowns (`NAV_GROUPS` in `AppShell.tsx`), no sidebar; phones = bottom bar 今日 / 公司 / 產品 / 專案 / 更多. Add a page by adding it to an existing group, not a new group.
- Colour system (`src/lib/companies.ts`): 5 companies (Bluluma, Sonykun, SwiftLift, SwiftSite, 欣曜 Shinya) each own one colour (left colour bar + chip); status uses only red / yellow / green / grey dots. Company colours never use red, yellow or green. NightClerk is a product, not a company.
- 產品 page (`/products`) lists every product from `src/data/product-lineup.ts` by stage (已上線 / 開發中 / 點子); 「該做的事」 comes from the linked pcc_projects tasks. KPI numbers only from a real data source, otherwise 「—」.

- 參考庫 (Dec 6 2026) = 風格庫 tab `?tab=ref`, data in `src/data/ref-library.ts`; every link opens a new window. 學習: 晨報 pushes one 本週必看 a week (`pcc_learning.pushed_at`); opening it sets `opened_at`; pg_cron `learn-autohide` moves items pushed 21+ days ago and never opened to status skip.
- No new tabs. New features go into an existing page or into the 晨報 (`hq-morning` edge function).
- New skill / automation = one `pcc_agents` row (fun `name`, `name_zh`, `avatar`, `department_id`). New department = one `pcc_departments` row with `duty`, `schedule`, `output`, `escalate` filled (部門說明卡). The 團隊 office animation draws a room per department and a desk per agent from these rows, so nothing else needs editing. New avatar ids get art in `RobotAvatar.tsx` + a body colour in `AgentOffice.tsx` `BODY`.
- Only items on the shared 叫醒老闆清單 (`pcc_meta` key `escalation`) may push-notify Sony; everything else waits for the 晨報.
- Leads live in `pcc_leads` (業務部, hourly scheduled task). Client emails from Sony's own brands are Gmail drafts only — never sent automatically.
- 團隊 page top = HQ 互動辦公室 (`InteractiveOffice.tsx` → `OverseerOffice.tsx`, data in `src/data/office.ts`): Overseer view on a dark navy floor, laid out in design units (`officeLayout`, 1640 wide on desktop / 860 on phones) and scaled to the full content width so every employee is visible at once. Wall screens on top (上班中 / 今天完成 / 等你批准, real numbers), one zone per `pcc_departments` row, one desk per `pcc_agents` row, plus a 茶水間 (coffee machine + printer). Robots sit with their BACK to Sony typing (`public/office/<station>/back.webp`, heights in `SEAT_H`); office life uses every pose: they get up and walk to the coffee machine / printer or carry files to another department's desk (Storage poses walking / carrying / idle via `spriteUrl`), glance back (`turn.webp`), and a robot whose station has something to approve stands beside its desk holding the approval sign (waiting pose). Tapping a robot: it turns, stands up facing Sony (bigger, talking dots) and STAYS standing while its panel is open; closing the panel sends it back to its seat. The office is full width; under it sits a compact department grid (no scrolling) and, on desktop (≥1024px), the chat window opens below that. Phones: bottom sheet. Desk/robot states come from real data only: `pcc_office_tasks` (queued/working → fast typing, review → standing with the approval sign), a `pcc_agent_runs` row in the last 30 min, open `pcc_proposals` for Atlas, agent status idle (asleep) / broken (出錯). 審批桌 approve / 退回 only flips the row status — it must never send or publish anything. Dropping an image anywhere on the office uploads to Storage `hq-office/refs/` and queues a 設計部 `kind=logo` task. A new station needs back/turn sprites + a `SEAT_H` entry + Storage pose sprites. Home page `OfficeStrip.tsx` = the same desks in a slowly panning row (decorative). Atlas = big-screen head, no crown, bigger desk.
- 董事會 (Dec 6 2026): directors are Q版 robot sprites in the SAME art style as the office robots (`public/board/<id>.webp`, source sheet in brand-assets `board-robots/`), each with its own accessory; guests use `guest.webp` (hooded mystery robot). New permanent director = new sprite in the same style + add its id to `BOARD_SPRITES` in `BoardRoom.tsx`.
- Logo 下載 (Dec 6 2026): `/pricing` shows `LogoKitPanel` under the Sales Kit — it lists BlulumaHQ/brand-assets live via the GitHub API, so new logos appear without HQ changes.
