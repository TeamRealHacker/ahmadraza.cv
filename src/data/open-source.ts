/* Merged pull requests to projects other people maintain. Every entry was
   checked as merged on GitHub (2026-12-16) before it was listed here. */
export type OssPr = { repo: string; n: number; title: string; url: string };
export type OssRepo = { repo: string; name: string; about: string; url: string; shipped?: { tag: string; url: string } };

export const OSS_REPOS: OssRepo[] = [
  {
    repo: "punkpeye/fastmcp", name: "FastMCP", about: "TypeScript framework for MCP servers", url: "https://github.com/punkpeye/fastmcp",
    shipped: { tag: "v4.30.34", url: "https://github.com/punkpeye/fastmcp/releases/tag/v4.30.34" },
  },
  { repo: "gelenmedya/rustyfiles", name: "RustyFiles", about: "File manager for Windows and macOS, in Rust", url: "https://github.com/gelenmedya/rustyfiles" },
  { repo: "OpsiMate/OpsiMate", name: "OpsiMate", about: "Open-source alert management for NOC/DevOps", url: "https://github.com/OpsiMate/OpsiMate" },
];

export const OSS_PRS: OssPr[] = [
  { repo: "punkpeye/fastmcp", n: 686, title: "Send the health endpoint's text with a UTF-8 charset", url: "https://github.com/punkpeye/fastmcp/pull/686" },
  { repo: "punkpeye/fastmcp", n: 687, title: "CLI: say why validate failed when the command printed nothing", url: "https://github.com/punkpeye/fastmcp/pull/687" },
  { repo: "punkpeye/fastmcp", n: 688, title: "OpenAPI: leave out null members of a header array or object", url: "https://github.com/punkpeye/fastmcp/pull/688" },
  { repo: "punkpeye/fastmcp", n: 689, title: "Edge: treat an Accept media range weighted q=0 as not accepted", url: "https://github.com/punkpeye/fastmcp/pull/689" },
  { repo: "gelenmedya/rustyfiles", n: 2789, title: "Down in the address box puts the highlighted folder in the box", url: "https://github.com/gelenmedya/rustyfiles/pull/2789" },
  { repo: "OpsiMate/OpsiMate", n: 1523, title: "Log errors swallowed by client catch blocks", url: "https://github.com/OpsiMate/OpsiMate/pull/1523" },
];
