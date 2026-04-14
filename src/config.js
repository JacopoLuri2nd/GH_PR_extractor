const fs = require("fs");

function loadConfig(configPath) {
	const content = fs.readFileSync(configPath, "utf8");
	return JSON.parse(content);
}

function parseOwnerRepo(repoUrlTemplate, project) {
	const repoUrl = repoUrlTemplate.replace("{project}", project);
	const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)(?:\.git)?$/i);

	if (!match) {
		throw new Error(`Cannot parse owner/repo from URL: ${repoUrl}`);
	}

	return `${match[1]}/${match[2]}`;
}

module.exports = {
	loadConfig,
	parseOwnerRepo
};
