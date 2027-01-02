import { checklist, type Finding } from "./scan";

export async function fileIssues(
  rows: Finding[],
  request: (url: string, init: RequestInit) => Promise<Response> = fetch
) {
  if (!rows.length) return;
  const base =
    "https://api.github.com/repos/" + process.env.GITHUB_REPOSITORY + "/issues";
  const headers = { Authorization: "Bearer " + process.env.GITHUB_TOKEN };
  const titles = new Set<string>();
  for (let page = 1; ; page++) {
    const res = await request(base + "?state=open&per_page=100&page=" + page, {
      headers,
    });
    if (!res.ok) throw Error("List issues: " + res.status);
    const issues = (await res.json()) as {
      title: string;
      pull_request?: unknown;
    }[];
    for (const issue of issues)
      if (!issue.pull_request) titles.add(issue.title);
    if (issues.length < 100) break;
  }
  for (const [title, items] of Map.groupBy(
    rows,
    (r) => `release-radar: ${r.package} ${r.from} → ${r.to}`
  )) {
    if (titles.has(title)) continue;
    const res = await request(base, {
      method: "POST",
      headers,
      body: JSON.stringify({
        title,
        labels: ["needs-guidance"],
        body: checklist(items),
      }),
    });
    if (!res.ok) throw Error(title + " " + res.status);
  }
}
if (import.meta.main) await fileIssues(await Bun.file(process.argv[2]).json());
