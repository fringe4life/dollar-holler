import { readdirSync } from "node:fs";
type Repository = { url: string; directory?: string };
type Versions = Record<string, { repository?: Repository | string }>;
type Note = { body: string; url: string };

export function section(body: string, v: string) {
  const lines = body.split("\n");
  const start = lines.findIndex(
    (l) =>
      /^#+ /.test(l) && l.replace(/^#+ (?:\[)?v?/, "").split(/[\s\]]/)[0] === v
  );
  if (start < 0) return "";
  const depth = lines[start].indexOf(" ");
  return lines
    .slice(start + 1)
    .join("\n")
    .split(new RegExp("^#{1," + depth + "} ", "m"))[0];
}

export function provider(
  dir?: string,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch
) {
  const files = dir ? readdirSync(dir) : [];
  const responses = new Map<string, Promise<Response>>();
  const cache = new Map<string, Promise<Versions>>();
  async function get(url: string) {
    const token = process.env.GITHUB_TOKEN;
    if (!responses.has(url))
      responses.set(
        url,
        request(url, {
          headers:
            token && url.startsWith("https://api.github.com/")
              ? { Authorization: "Bearer " + token }
              : {},
        })
      );
    const res = (await responses.get(url)!).clone();
    if (res.status === 404) return;
    if (!res.ok) throw Error(url + " " + res.status);
    return res;
  }
  async function metadata(name: string): Promise<Versions> {
    if (dir) {
      const prefix = name.replaceAll("/", "-").replace(/^@/, "") + "-";
      return Object.fromEntries(
        files
          .filter((f) => f.startsWith(prefix) && f.endsWith(".md"))
          .map((f) => [f.slice(prefix.length, -3), {}])
      );
    }
    const res = await get(
      "https://registry.npmjs.org/" + encodeURIComponent(name)
    );
    return res ? ((await res.json()) as { versions: Versions }).versions : {};
  }
  function versions(name: string) {
    if (!cache.has(name)) cache.set(name, metadata(name));
    return cache.get(name)!;
  }
  async function read(
    name: string,
    v: string,
    parent?: string
  ): Promise<Note[]> {
    if (dir) {
      const url =
        dir +
        "/" +
        name.replaceAll("/", "-").replace(/^@/, "") +
        "-" +
        v +
        ".md";
      return [{ url, body: await Bun.file(url).text() }];
    }
    const repository = (await versions(name))[v]?.repository;
    const { url, directory } =
      typeof repository === "string" ? { url: repository } : (repository ?? {});
    const repo = url
      ?.match(/github\.com[:/]([\w.-]+\/[\w.-]+)/i)?.[1]
      .replace(/\.git$/, "");
    if (!repo || (parent && repo !== parent)) return [];
    const notes: Note[] = [];
    const path = directory ? directory + "/CHANGELOG.md" : "CHANGELOG.md";
    const tags = ["v" + v, v, name + "@" + v];
    if (directory) tags.unshift(tags.pop()!);
    for (const tag of tags) {
      const res = await get(
        "https://api.github.com/repos/" +
          repo +
          "/releases/tags/" +
          encodeURIComponent(tag)
      );
      if (res) {
        const release = (await res.json()) as {
          body: string;
          html_url: string;
        };
        notes.push({ body: release.body ?? "", url: release.html_url });
      } else if (!directory) continue;
      if (!directory) break;
      const raw = await get(
        "https://raw.githubusercontent.com/" + repo + "/" + tag + "/" + path
      );
      if (raw)
        notes.push({
          body: section(await raw.text(), v),
          url: "https://github.com/" + repo + "/blob/" + tag + "/" + path,
        });
      if (notes.some((n) => n.body)) break;
    }
    if (!notes.length && !directory) {
      for (const tag of tags) {
        const url =
          "https://raw.githubusercontent.com/" + repo + "/" + tag + "/" + path;
        const res = await get(url);
        if (res) {
          notes.push({ body: section(await res.text(), v), url });
          break;
        }
      }
    }
    if (!parent) {
      const children = new Set<string>();
      for (const { body } of notes) {
        for (const block of body.split(/updated dependencies/i).slice(1)) {
          for (const [, pkg, version] of block
            .split(/\n\s*\n/)[0]
            .matchAll(/(@[\w.-]+\/[\w.-]+|[\w.-]+)@([\w.-]+)/g)) {
            if (version === v && pkg !== name) children.add(pkg);
          }
        }
      }
      for (const pkg of children) notes.push(...(await read(pkg, v, repo)));
    }
    return notes;
  }
  return { versions, read };
}
