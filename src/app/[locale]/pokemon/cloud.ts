import type { Album } from "./album";

export const accountPath = "/api/pokemon/account";
type Profile = { id: string };

export async function loadCloud() {
  const response = await fetch(accountPath + "/album", {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("album");
  return response.json() as Promise<{
    user: Profile | null;
    album?: Album;
    managed?: boolean;
    trades?: boolean;
    revision: number;
  }>;
}

// Serialize writes and stop on conflicts instead of replacing another device's progress.
export function cloudAlbum(
  profile: Profile,
  revision: number,
  onFailure: () => void,
  managed = false,
  trades = false,
) {
  let pending = Promise.resolve();
  let failed = false;
  return {
    profile,
    managed,
    trades,
    get revision() {
      return revision;
    },
    adopt(next: number) {
      if (next < revision) return false;
      revision = next;
      return true;
    },
    async request<T>(
      action: "play" | "trade" | "profile",
      payload: object,
    ): Promise<T> {
      await pending;
      if (failed || (!managed && action !== "profile")) throw Error("album");
      const response = await fetch(accountPath + "/" + action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, owner: profile.id, revision }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error("request");
      return response.json();
    },
    save(album: Album) {
      pending = pending
        .then(async () => {
          if (failed) return;
          const response = await fetch(accountPath + "/album", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ owner: profile.id, revision, album }),
            keepalive: true,
          });
          if (!response.ok) throw new Error("save");
          revision = (await response.json()).revision;
        })
        .catch(() => {
          failed = true;
          onFailure();
        });
    },
    async logout() {
      await pending;
      const response = await fetch(accountPath + "/logout", { method: "POST" });
      if (response.ok) location.reload();
      else onFailure();
    },
  };
}
