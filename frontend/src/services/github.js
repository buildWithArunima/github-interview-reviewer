// src/services/github.js

const GITHUB_API = "https://api.github.com";

// Priority file patterns to fetch
const PRIORITY_FILES = [
  /README\.md$/i,
  /package\.json$/,
  /requirements\.txt$/,
  /go\.mod$/,
  /index\.(js|ts|jsx|tsx)$/,
  /app\.(js|ts|py)$/,
  /main\.(js|ts|py|go)$/,
  /server\.(js|ts)$/,
  /schema\.(js|ts|graphql)$/,
  /models?\//,
  /routes?\//,
  /controllers?\//,
];

export async function fetchRepoData(repoUrl) {
  // Parse owner/repo from URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) throw new Error("Invalid GitHub URL");
  const [, owner, repo] = match;

  // 1. Get repo metadata
  const meta = await githubGet(`/repos/${owner}/${repo}`);

  // 2. Get full file tree (recursive)
  const treeRes = await githubGet(
    `/repos/${owner}/${repo}/git/trees/${meta.default_branch}?recursive=1`
  );

  // 3. Filter to priority files only, cap at ~15 files
  const priorityFiles = treeRes.tree
    .filter(f => f.type === "blob" && PRIORITY_FILES.some(p => p.test(f.path)))
    .slice(0, 15);

  // 4. Fetch file contents (base64 decoded)
  const fileContents = await Promise.all(
    priorityFiles.map(async (file) => {
      const res = await githubGet(`/repos/${owner}/${repo}/contents/${file.path}`);
      const content = atob(res.content.replace(/\n/g, ""));
      return {
        path: file.path,
        content: content.slice(0, 3000), // cap each file at 3000 chars
      };
    })
  );

  return {
    name: meta.name,
    description: meta.description,
    language: meta.language,
    stars: meta.stargazers_count,
    topics: meta.topics,
    files: fileContents,
  };
}

async function githubGet(path) {
  const token = typeof process !== "undefined" && process.env.GITHUB_TOKEN;
  const headers = {
    Accept: "application/vnd.github+json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
  const res = await fetch(`${GITHUB_API}${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  return res.json();
}