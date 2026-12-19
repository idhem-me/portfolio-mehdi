import type { Album } from "./album";

export const accountPath = "/api/pokemon/account";
type Profile = { id: string; name: string };

export async function loadCloud() {
  const response = await fetch(accountPath + "/album", {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("album");
  return response.json() as Promise<{
    user: Profile | null;
    album?: Album;
    revision: number;
  }>;
}

// Serialize writes and stop on conflicts instead of replacing another device's progress.
export function cloudAlbum(
  profile: Profile,
  revision: number,
  onFailure: () => void,
) {
  let pending = Promise.resolve();
  let failed = false;
  return {
    profile,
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
