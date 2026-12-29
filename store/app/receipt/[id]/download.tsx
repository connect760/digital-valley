"use client";
import { useState } from "react";
export function Download({
  id,
  order,
  token,
}: {
  id: string;
  order: string;
  token: string;
}) {
  const [state, set] = useState("Download");
  return (
    <button
      disabled={state === "Preparing…"}
      onClick={async () => {
        set("Preparing…");
        try {
          const r = await fetch("/api/entitlements/" + id + "/download", {
            method: "POST",
            body: new URLSearchParams({ order, token }),
          });
          if (!r.ok) throw Error();
          const d = await r.json();
          location.assign(d.url);
          set("Download again");
        } catch {
          set("Grant unavailable");
        }
      }}
    >
      {state}
    </button>
  );
}
