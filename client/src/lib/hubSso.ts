import { useEffect, useState } from "react";
import { clearGuestUser } from "@/lib/guest-utils";

export type HubIdentity = { email: string; name: string; phone: string };

/** Whether this site signs people up through NAIOSH Hub, and who just came back from it. */
export function useHubSso() {
  const [state, setState] = useState<{ required: boolean; identity: HubIdentity | null } | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/auth/hub/pending", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data) => active && setState(data))
      .catch((error) => {
        console.error("Hub login state failed:", error);
        if (active) setState({ required: false, identity: null });
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

export function goToHub(mode: "login" | "register") {
  clearGuestUser();
  window.location.assign(`/auth/hub/start?mode=${mode}`);
}
