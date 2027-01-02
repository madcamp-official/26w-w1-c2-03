"use client";

import { useState } from "react";
import { buttonClass, ErrorText } from "@/components/ui";
import { callApi } from "@/lib/call-api";

export function JoinButton({ code, full }: { code: string; full: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join() {
    setBusy(true);
    setError("");
    try {
      const { trip_id } = await callApi<{ trip_id: string }>(
        "POST",
        `/api/invites/${encodeURIComponent(code)}/join`,
      );
      window.location.replace(`/trips/${trip_id}/plan?joined=1`);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <button type="button" onClick={join} disabled={busy || full} className={buttonClass("accent")}>
        {busy ? "참여하는 중..." : "참여하기"}
      </button>
    </>
  );
}
