import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const [App, setApp] = useState<React.ComponentType | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let on = true;
    import("@/game/ui").then(m => { if (on) setApp(() => m.GameApp); }).catch(e => setErr(String(e)));
    return () => { on = false; };
  }, []);
  if (err) return <main className="game-menu"><h2>Hindi mabuksan</h2><p>{err}</p></main>;
  if (!App) {
    return (
      <main className="game-menu splash">
        <p className="tagline">MATAYA TAYA</p>
        <p>Binubuksan ang kalye…</p>
        <div className="loading-bar"><i /></div>
      </main>
    );
  }
  return <App />;
}
