/**
 * Minimal GitLab REST client for CI scripts (Node 22+, no dependencies).
 *
 * Reads GITLAB_API_TOKEN, CI_API_V4_URL and CI_PROJECT_ID. CI_JOB_TOKEN is not
 * used because it cannot write issues, merge request notes or labels.
 */

export class GitLab {
  /** @param {{api: string, token: string, projectId: string}} cfg */
  constructor({ api, token, projectId }) {
    this.api = api;
    this.token = token;
    this.projectId = projectId;
  }

  /** Returns a client, or null when the environment is not configured. */
  static fromEnv(env = process.env) {
    const { GITLAB_API_TOKEN: token, CI_API_V4_URL: api, CI_PROJECT_ID: projectId } = env;
    return token && api && projectId ? new GitLab({ api, token, projectId }) : null;
  }

  /** Project-scoped path, e.g. project('/issues') -> /projects/<id>/issues */
  project(path = '') {
    return `/projects/${encodeURIComponent(this.projectId)}${path}`;
  }

  /** @returns {Promise<{status:number, headers:Headers, data:any}>} throws on non-2xx */
  async req(method, path, body) {
    const res = await fetch(`${this.api}${path}`, {
      method,
      headers: { 'PRIVATE-TOKEN': this.token, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
    return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null };
  }

  /** Collect every page of a list endpoint (capped to avoid runaway loops). */
  async list(path, maxPages = 20) {
    const sep = path.includes('?') ? '&' : '?';
    const out = [];
    for (let page = 1; page <= maxPages; page++) {
      const { data } = await this.req('GET', `${path}${sep}per_page=100&page=${page}`);
      out.push(...data);
      if (data.length < 100) break;
    }
    return out;
  }
}
