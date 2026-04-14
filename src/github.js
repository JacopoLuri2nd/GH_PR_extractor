const { execFileSync } = require("child_process");

function fetchOpenPrs(fullRepoName) {
	const raw = execFileSync(
		"gh",
		[
			"pr",
			"list",
			"--repo",
			fullRepoName,
			"--state",
			"open",
			"--limit",
			"200",
			"--json",
			"number,title,author,url,createdAt,updatedAt"
		],
		{ encoding: "utf8" }
	);

	return JSON.parse(raw);
}

module.exports = {
	fetchOpenPrs
};
