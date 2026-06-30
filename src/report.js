const { toEuDate } = require("./utils/date");

function getLatestUpdate(prs) {
	if (!Array.isArray(prs) || prs.length === 0) return "-";
	return prs.reduce((max, cur) =>
		new Date(cur.updatedAt) > new Date(max.updatedAt) ? cur : max
	).updatedAt;
}

function getOldestOpen(prs) {
	if (!Array.isArray(prs) || prs.length === 0) return "-";
	return prs.reduce((min, cur) =>
		new Date(cur.createdAt) < new Date(min.createdAt) ? cur : min
	).createdAt;
}

function escapeMd(value) {
	return String(value).replace(/\|/g, "\\|");
}

function buildMarkdownReport(result) {
	const lines = [];
	lines.push(`# Open PR Summary (${result.group})`);
	lines.push("");
	lines.push(`Generated at: ${toEuDate(result.generatedAt)}`);
	lines.push(`Total open PRs: ${result.totalOpenPrs}`);
	lines.push("");
	lines.push("## Projects Overview");
	lines.push("");
	lines.push("| Project | Repo | Open PRs | Last activity | Oldest open PR |");
	lines.push("| --- | --- | ---: | --- | --- |");

	for (const repoInfo of result.repos) {
		const prs = repoInfo.openPrs || [];
		const latestUpdate = toEuDate(getLatestUpdate(prs));
		const oldestOpen = toEuDate(getOldestOpen(prs));
		const note = repoInfo.error ? `⚠️ ${escapeMd(repoInfo.error)}` : "";
		lines.push(
			`| ${escapeMd(repoInfo.project)} | ${escapeMd(repoInfo.repo)} | ${repoInfo.openPrCount || 0} | ${latestUpdate}${note ? ` ${note}` : ""} | ${oldestOpen} |`
		);
	}

	lines.push("");
	lines.push("## Open PR Details");

	for (const repoInfo of result.repos) {
		if (repoInfo.error) {
			lines.push("");
			lines.push(`### ${repoInfo.project}`);
			lines.push("");
			lines.push(`> ⚠️ Error: ${repoInfo.error}`);
			continue;
		}

		if (!repoInfo.openPrs || repoInfo.openPrs.length === 0) {
			continue;
		}

		lines.push("");
		lines.push(`### ${repoInfo.project} (${repoInfo.openPrCount})`);
		lines.push("");
		lines.push("| # | Title | Author | Created | Updated | URL |");
		lines.push("| ---: | --- | --- | --- | --- | --- |");

		for (const pr of repoInfo.openPrs) {
			lines.push(
				`| ${pr.number} | ${escapeMd(pr.title)} | ${escapeMd(pr.author?.login || "-")} | ${toEuDate(pr.createdAt)} | ${toEuDate(pr.updatedAt)} | ${escapeMd(pr.url)} |`
			);
		}
	}

	lines.push("");
	return lines.join("\n");
}

function buildBranchesMarkdownSection(branchesResult) {
	const lines = [];
	lines.push("---");
	lines.push("");
	lines.push(`## Branches Summary (${branchesResult.group})`);
	lines.push("");
	lines.push(`Stale threshold: ${branchesResult.staleDays} days without commits`);
	lines.push("");
	lines.push("| Project | Total | Stale | No PR | Active (with PR) |");
	lines.push("| --- | ---: | ---: | ---: | ---: |");

	for (const repoInfo of branchesResult.repos) {
		if (repoInfo.error) {
			lines.push(`| ${escapeMd(repoInfo.project)} | ⚠️ ${escapeMd(repoInfo.error)} | | | |`);
		} else {
			lines.push(
				`| ${escapeMd(repoInfo.project)} | ${repoInfo.totalBranches} | ${repoInfo.staleBranches} | ${repoInfo.noPrBranches} | ${repoInfo.activeBranches} |`
			);
		}
	}

	lines.push("");
	lines.push("## Branch Details");

	const categories = [
		{ key: "stale", label: "Stale branches (no commits in last N days)" },
		{ key: "noPr", label: "Branches without an open PR" },
		{ key: "active", label: "Active branches (with open PR)" }
	];

	for (const repoInfo of branchesResult.repos) {
		if (repoInfo.error || !repoInfo.branches || repoInfo.branches.length === 0) continue;

		lines.push("");
		lines.push(`### ${repoInfo.project}`);

		for (const { key, label } of categories) {
			const group = repoInfo.branches.filter((b) => b.category === key);
			if (group.length === 0) continue;

			lines.push("");
			lines.push(`#### ${label} (${group.length})`);
			lines.push("");
			lines.push("| Branch | Author | Last commit | Age (days) | Commits ahead | PR |");
			lines.push("| --- | --- | --- | ---: | ---: | --- |");

			for (const branch of group) {
				const pr = branch.associatedPr;
				const prCell = pr ? `[#${pr.number}](${pr.url})` : "-";
				lines.push(
					`| ${escapeMd(branch.name)} | ${escapeMd(branch.author || "-")} | ${toEuDate(branch.lastCommitDate)} | ${branch.ageInDays ?? "-"} | ${branch.aheadBy ?? "-"} | ${prCell} |`
				);
			}
		}
	}

	lines.push("");
	return lines.join("\n");
}

module.exports = {
	buildMarkdownReport,
	buildBranchesMarkdownSection
};
