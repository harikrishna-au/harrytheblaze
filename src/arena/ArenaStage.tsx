import { Outlet } from "react-router-dom";
import AppShell from "@/app/AppShell";

/**
 * The arena's lobby screens (front page, matchmaking, private rooms, profile, leaderboard, results) sit inside the
 * site's own frame: the same top bar, sidebar and mobile tab bar as every other page. Only the live match, the
 * code editor, takes over the whole screen.
 */
export default function ArenaStage() {
  return (
    <AppShell>
      <div className="arena arena-stage">
        <Outlet />
      </div>
    </AppShell>
  );
}
