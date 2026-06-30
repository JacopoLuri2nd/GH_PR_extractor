# prex

CLI tool to fetch **open Pull Requests** and **branch state** across a group of GitHub repositories.
Every run saves timestamped JSON snapshots in `history/` (PRs) and `branches_history/` (branches) for sprint retrospective tracking.

---

## Prerequisites

| Tool | Purpose |
| --- | --- |
| [Node.js](https://nodejs.org) ≥ 18 | Runtime |
| [GitHub CLI (`gh`)](https://cli.github.com) | GitHub API access |

Make sure you are authenticated with `gh`:

```bash
gh auth login
```

---

## Installation

### Local (development)

```bash
npm install
```

### Global — install `prex` system-wide

From the project folder, run once:

```bash
npm link
```

Alternative:

```bash
npm install -g .
```

Difference:

- `npm link`: best for development, global command updates immediately when you change local code.
- `npm install -g .`: installs a fixed snapshot; after local changes you must run it again.

`prex` will then be available from **any directory** on your machine:

```bash
prex --help
```

> To uninstall later: `npm unlink -g gh_pr_extractor`

---

## Configuration

Edit `repos_to_fetch.json` to define your repository groups:


- **`repoUrlTemplate`** — URL template; `{project}` is replaced with each repo name.
- Each **top-level key** (except `repoUrlTemplate`) is a group you can query with `-g`.

---

## Usage

```
prex [options]
```

### Options

| Flag | Short | Description | Default |
| --- | --- | --- | --- |
| `--group <name>` | `-g` | Repository group to query (key in `repos_to_fetch.json`) | `IL` |
| `--md [path]` | `-m` | Write the Markdown summary to file instead of printing it in console | `open_prs_summary.md` in current dir |
| `--version` | `-V` | Print the version number | |
| `--help` | `-h` | Display help | |

---

## Examples

### Print open PRs to console (default group: IL)

```bash
prex
```

### Query a specific group (key from repos_to_fetch.json)

```bash
prex --group OtherGroup
prex -g OtherGroup
```

### Generate a Markdown summary (default filename in current dir)

```bash
prex --md
prex -m
```

### Generate Markdown with a custom filename

```bash
prex --md report.md
prex -m report.md
```

### Generate Markdown to a specific folder

```bash
prex --md ./reports/sprint_42.md
prex -g OtherGroup -m ./reports/other_sprint_42.md
```

### Redirect console Markdown output to a file manually

```bash
prex > report.md
```

### Show version or help

```bash
prex --version
prex -V
prex --help
prex -h
```

### npm scripts shortcuts

```bash
npm run prs          # prex  (JSON to console, snapshot saved to history/)
npm run prs:md       # prex --md  (Markdown in current dir)
```

---

## Output

### JSON snapshot (always saved)

Every run saves a snapshot in `history/` regardless of other options:

```
history/open_prs_IL_2026-04-14_09-00.json
history/open_prs_IL_2026-04-14_15-30.json
history/open_prs_OtherGroup_2026-04-15_08-00.json
```

Filename format: `open_prs_<group>_<YYYY-MM-DD_HH-mm>.json`

#### JSON structure

```json
{
  "group": "IL",
  "generatedAt": "2026-04-14T09:00:00.000Z",
  "totalOpenPrs": 22,
  "repos": [
    {
      "project": "RepoOne",
      "repo": "your-org/RepoOne",
      "openPrCount": 3,
      "openPrs": [
        {
          "number": 42,
          "title": "My PR title",
          "author": { "login": "username", "is_bot": false },
          "createdAt": "2026-03-30T07:31:45Z",
          "updatedAt": "2026-04-10T08:58:25Z",
          "url": "https://github.com/your-org/RepoOne/pull/42"
        }
      ]
    }
  ]
}
```

### Markdown summary (`--md`)

When `--md` is specified the tool writes `open_prs_summary.md` containing:

1. **Projects Overview** table — one row per repo with open PR count, last activity date, and date of oldest open PR.
2. **Open PR Details** section — one table per repo that has open PRs, with PR number, title, author, opened date, and last updated date.

---

## History folder for KPI tracking

The `history/` folder accumulates one JSON file per run.  
To track the **numero di PR aperte per sprint** KPI, run the tool at the start/end of each sprint and compare `totalOpenPrs` across snapshots.

```
history/
├── open_prs_IL_2026-04-07_09-00.json   ← start of sprint N
├── open_prs_IL_2026-04-14_09-00.json   ← end of sprint N / start of sprint N+1
└── ...
```

---

## Branches analysis

Every run also fetches branch state for each repo in the group and saves a snapshot in `branches_history/` (separate from `history/`).

### Branch categories

| Category | Criteria |
| --- | --- |
| **Stale** | No commits in the last 14 days |
| **No PR** | No open PR associated, last commit < 14 days |
| **Active** | Has an open PR associated |

### Fields per branch

| Field | Description |
| --- | --- |
| `name` | Branch name |
| `author` | GitHub login of the last committer |
| `lastCommitDate` | ISO date of the last commit |
| `ageInDays` | Days since last commit |
| `aheadBy` | Commits ahead of the default branch (`main`) |
| `isStale` | `true` if age ≥ 14 days |
| `category` | `stale` \| `noPr` \| `active` |
| `associatedPr` | `{ number, title, url }` if an open PR targets this branch, otherwise `null` |

### Branches snapshot structure

```json
{
  "group": "IL",
  "generatedAt": "2026-06-30T08:00:00.000Z",
  "staleDays": 14,
  "repos": [
    {
      "project": "RepoOne",
      "repo": "your-org/RepoOne",
      "defaultBranch": "main",
      "totalBranches": 8,
      "staleBranches": 2,
      "noPrBranches": 3,
      "activeBranches": 3,
      "branches": [...]
    }
  ]
}
```

Filename format: `branches_<group>_<YYYY-MM-DD_HH-mm>.json`

### Markdown / console output

Branch data is appended below the existing PR summary, with:
1. **Branches Summary** table — one row per repo with counts per category.
2. **Branch Details** section — per repo and category, listing each branch with author, last commit date, age, commits ahead of `main`, and linked PR if present.
