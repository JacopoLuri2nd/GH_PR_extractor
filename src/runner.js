const fs = require("fs");
const path = require("path");
const { HISTORY_DIR, BRANCHES_HISTORY_DIR, STALE_DAYS } = require("./constants");
const { buildTimestamp } = require("./utils/date");
const { parseOwnerRepo } = require("./config");
const { fetchOpenPrs, fetchBranches } = require("./github");
const { buildMarkdownReport, buildBranchesMarkdownSection } = require("./report");

function runExtraction({ group, repoUrlTemplate, projects, mdOutputPath, logger }) {
	const now = new Date();
	const startedAtMs = Date.now();
	const result = {
		group,
		generatedAt: now.toISOString(),
		totalOpenPrs: 0,
		repos: []
	};
	const branchesResult = {
		group,
		generatedAt: now.toISOString(),
		staleDays: STALE_DAYS,
		repos: []
	};

	logger(`Fetching open PRs and branches for group '${group}' (${projects.length} repos)...`);

	for (let i = 0; i < projects.length; i += 1) {
		const project = projects[i];
		const fullRepoName = parseOwnerRepo(repoUrlTemplate, project);
		logger(`[${i + 1}/${projects.length}] ${fullRepoName} ...`);

		let prs = [];
		try {
			prs = fetchOpenPrs(fullRepoName);
			result.totalOpenPrs += prs.length;
			result.repos.push({ project, repo: fullRepoName, openPrCount: prs.length, openPrs: prs });
			logger(`[${i + 1}/${projects.length}] ${fullRepoName}: ${prs.length} open PRs`);
		} catch (error) {
			result.repos.push({ project, repo: fullRepoName, openPrCount: 0, error: error.message });
			logger(`[${i + 1}/${projects.length}] PR fetch failed (${error.message})`);
		}

		try {
			const { defaultBranch, branches } = fetchBranches(fullRepoName, prs, now, STALE_DAYS);
			const stale = branches.filter((b) => b.category === "stale").length;
			const noPr = branches.filter((b) => b.category === "noPr").length;
			const active = branches.filter((b) => b.category === "active").length;
			branchesResult.repos.push({
				project,
				repo: fullRepoName,
				defaultBranch,
				totalBranches: branches.length,
				staleBranches: stale,
				noPrBranches: noPr,
				activeBranches: active,
				branches
			});
			logger(`[${i + 1}/${projects.length}] ${fullRepoName}: ${branches.length} branches (${stale} stale, ${noPr} no PR, ${active} active)`);
		} catch (error) {
			branchesResult.repos.push({ project, repo: fullRepoName, error: error.message });
			logger(`[${i + 1}/${projects.length}] branch fetch failed (${error.message})`);
		}
	}

	const elapsedSec = ((Date.now() - startedAtMs) / 1000).toFixed(1);
	logger(`Fetch completed in ${elapsedSec}s.`);

	fs.mkdirSync(HISTORY_DIR, { recursive: true });
	const timestamp = buildTimestamp(now);
	const jsonOutputPath = path.join(HISTORY_DIR, `open_prs_${group}_${timestamp}.json`);
	fs.writeFileSync(jsonOutputPath, JSON.stringify(result, null, 2), "utf8");
	logger(`PR snapshot saved       -> ${jsonOutputPath}`);

	fs.mkdirSync(BRANCHES_HISTORY_DIR, { recursive: true });
	const branchesJsonOutputPath = path.join(BRANCHES_HISTORY_DIR, `branches_${group}_${timestamp}.json`);
	fs.writeFileSync(branchesJsonOutputPath, JSON.stringify(branchesResult, null, 2), "utf8");
	logger(`Branches snapshot saved -> ${branchesJsonOutputPath}`);

	const fullMarkdown = buildMarkdownReport(result) + buildBranchesMarkdownSection(branchesResult);

	if (mdOutputPath) {
		fs.writeFileSync(mdOutputPath, fullMarkdown, "utf8");
		logger(`Markdown saved          -> ${mdOutputPath}`);
		logger(`Total open PRs          : ${result.totalOpenPrs}`);
	}

	return {
		result,
		branchesResult,
		markdownReport: fullMarkdown,
		jsonOutputPath,
		branchesJsonOutputPath
	};
}

module.exports = {
	runExtraction
};
