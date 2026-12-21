import type { Kind } from "@/lib/content";

/** What a code unlocks, per kind: every entry of that kind, or the entries with these slugs. */
export type Grant = Partial<Record<Kind, "all" | string[]>>;

export type Code = {
  /** SHA-256 of the code in lowercase hex. The code itself stays out of the repo. */
  hash: string;
  /** What the code is for. The repo is public: never name a company or a person. */
  note: string;
  grants: Grant;
  /** Last day the code works, YYYY-MM-DD in UTC. */
  expires?: string;
};

// The e2e codes' plaintext is in e2e/access.spec.ts, so anyone can use them: never let one
// unlock a real locked entry.
export const codes = [
  {
    hash: "654a4478c3cded8b2d06472034056fd67b703a258f0bc7675c16fc32122d3860",
    note: "e2e: example project",
    grants: { projects: ["example"] },
  },
  {
    hash: "8188f9e10bdd8ef0a34a43932538d7a77ffc6e58ea2f33202e94edefca57ffa5",
    note: "e2e: expired",
    grants: { projects: ["example"] },
    expires: "2020-01-01",
  },
  {
    hash: "bbb21e7566c4d2157c1450a3e79f7b7c2f00e119d0398405e57e64b39124505a",
    note: "e2e: hello post",
    grants: { writing: ["hello"] },
  },
  {
    hash: "22f3e36b8b40987a766d7734c745db9e906d6373e78829962bb3686fe0ab65f6",
    note: "admin",
    grants: { writing: "all", projects: "all" },
  },
  {
    hash: "0b7705fdcf57d417e671a095d8519f71b9ae41a71b6be12896e004dc7281f1e4",
    note: "projects",
    grants: { projects: "all" },
  },
  {
    hash: "3c528250b979cb4d126f412dddf729568433facc17d8349eb16f8376cdd79384",
    note: "writings",
    grants: { writing: "all" },
  },
] satisfies Code[];
