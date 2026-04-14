const fs = require("fs");
const path = require("path");
const { HISTORY_DIR } = require("./constants");
const { buildTimestamp } = require("./utils/date");
const { parseOwnerRepo } = require("./config");
const { fetchOpenPrs } = require("./github");
const { buildMarkdownReport } = require("./report");

function runExtraction({ group, repoUrlTemplate, projects, mdOutputPath, logger }) {
	const now = new Date();
	const startedAtMs = Date.now();
	const result = {
		group,
		generatedAt: now.toISOString(),
		totalOpenPrs: 0,
		repos: []
	};

	logger(`Fetching open PRs for group '${group}' (${projects.length} repos)...`);

	for (let i = 0; i < projects.length; i += 1) {
		const project = projects[i];
		const fullRepoName = parseOwnerRepo(repoUrlTemplate, project);
		logger(`[${i + 1}/${projects.length}] ${fullRepoName} ...`);

		try {
			const prs = fetchOpenPrs(fullRepoName);
			result.totalOpenPrs += prs.length;
			result.repos.push({ project, repo: fullRepoName, openPrCount: prs.length, openPrs: prs });
			logger(`[${i + 1}/${projects.length}] done (${prs.length} open PRs)`);
		} catch (error) {
			result.repos.push({ project, repo: fullRepoName, openPrCount: 0, error: error.message });
			logger(`[${i + 1}/${projects.length}] failed (${error.message})`);
		}
	}

	const elapsedSec = ((Date.now() - startedAtMs) / 1000).toFixed(1);
	logger(`Fetch completed in ${elapsedSec}s.`);

	fs.mkdirSync(HISTORY_DIR, { recursive: true });
	const timestamp = buildTimestamp(now);
	const jsonOutputPath = path.join(HISTORY_DIR, `open_prs_${group}_${timestamp}.json`);
	fs.writeFileSync(jsonOutputPath, JSON.stringify(result, null, 2), "utf8");
	logger(`Snapshot saved -> ${jsonOutputPath}`);

	let markdownReport = null;
	if (mdOutputPath) {
		markdownReport = buildMarkdownReport(result);
		fs.writeFileSync(mdOutputPath, markdownReport, "utf8");
		logger(`Markdown saved  -> ${mdOutputPath}`);
		logger(`Total open PRs  : ${result.totalOpenPrs}`);
	}

	return {
		result,
		markdownReport: markdownReport || buildMarkdownReport(result),
		jsonOutputPath
	};
}

module.exports = {
	runExtraction
};
