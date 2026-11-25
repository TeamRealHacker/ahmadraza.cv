import { site } from "@/data/site";

/**
 * GitHub data for the home page, fetched on the server and cached with ISR
 * (revalidated hourly). Every call fails soft: on any error the section
 * renders what it has and says the rest is unavailable — nothing is invented.
 * Optional GITHUB_TOKEN (server env) lifts the REST rate limit.
 */
export type ContribDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
export type GhRepo = {
  name: string; description: string | null; url: string; stars: number; forks: number;
  language: string | null; pushedAt: string; homepage: string | null;
};
export type GhData = {
  user: string;
  profileUrl: string;
  contributions: { total: number; days: ContribDay[]; longestStreak: number; currentStreak: number; best: ContribDay | null } | null;
  profile: { followers: number; publicRepos: number; avatar: string; name: string | null } | null;
  repos: GhRepo[];
};

const REVALIDATE = 3600;
const TIMEOUT = 6000;

function headers(): HeadersInit {
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "ahmadraza.cv" };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { ...init, next: { revalidate: REVALIDATE }, signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function streaks(days: ContribDay[]) {
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  for (let k = days.length - 1; k >= 0; k--) {
    if (days[k].count > 0) current++;
    else if (k === days.length - 1) continue; // today may still be empty
    else break;
  }
  return { longest, current };
}

export async function getGithub(): Promise<GhData> {
  const user = site.handle;
  const [contrib, profile, repos] = await Promise.all([
    getJson<{ total?: Record<string, number>; contributions?: { date: string; count: number; level: number }[] }>(
      `https://github-contributions-api.jogruber.de/v4/${user}?y=last`,
    ),
    getJson<{ followers: number; public_repos: number; avatar_url: string; name: string | null }>(
      `https://api.github.com/users/${user}`, { headers: headers() },
    ),
    getJson<{ name: string; description: string | null; html_url: string; stargazers_count: number; forks_count: number; language: string | null; pushed_at: string; fork: boolean; archived: boolean; homepage: string | null }[]>(
      `https://api.github.com/users/${user}/repos?per_page=100&sort=pushed&type=owner`, { headers: headers() },
    ),
  ]);

  let contributions: GhData["contributions"] = null;
  const raw = contrib?.contributions ?? [];
  if (raw.length) {
    const days = raw.map((d) => ({ date: d.date, count: d.count, level: Math.max(0, Math.min(4, d.level)) as ContribDay["level"] }));
    const total = Object.values(contrib?.total ?? {})[0] ?? days.reduce((a, d) => a + d.count, 0);
    const { longest, current } = streaks(days);
    const best = days.reduce<ContribDay | null>((b, d) => (!b || d.count > b.count ? d : b), null);
    contributions = { total, days, longestStreak: longest, currentStreak: current, best };
  }

  const top = (repos ?? [])
    .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== user.toLowerCase())
    .sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at))
    .slice(0, 6)
    .map((r) => ({
      name: r.name, description: r.description, url: r.html_url, stars: r.stargazers_count, forks: r.forks_count,
      language: r.language, pushedAt: r.pushed_at, homepage: r.homepage || null,
    }));

  return {
    user,
    profileUrl: `https://github.com/${user}`,
    contributions,
    profile: profile ? { followers: profile.followers, publicRepos: profile.public_repos, avatar: profile.avatar_url, name: profile.name } : null,
    repos: top,
  };
}
