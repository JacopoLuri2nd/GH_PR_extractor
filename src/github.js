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
			"number,title,author,url,createdAt,updatedAt,headRefName"
		],
		{ encoding: "utf8" }
	);

	return JSON.parse(raw);
}

function _fetchBranchNodes(owner, repo) {
	const allNodes = [];
	let defaultBranch = "main";
	let cursor = null;

	do {
		const afterPart = cursor ? `, after: "${cursor}"` : "";
		const query = [
			`{ repository(owner: "${owner}", name: "${repo}") {`,
			`defaultBranchRef { name }`,
			`refs(refPrefix: "refs/heads/", first: 100${afterPart}) {`,
			`pageInfo { hasNextPage endCursor }`,
			`nodes { name target { ... on Commit {`,
			`committedDate author { user { login } name }`,
			`} } } } } }`
		].join(" ");

		const raw = execFileSync("gh", ["api", "graphql", "-f", `query=${query}`], { encoding: "utf8" });
		const data = JSON.parse(raw);
		const repoData = data.data.repository;

		if (!cursor) {
			defaultBranch = repoData.defaultBranchRef?.name || "main";
		}

		const refs = repoData.refs;
		allNodes.push(...refs.nodes);
		cursor = refs.pageInfo.hasNextPage ? refs.pageInfo.endCursor : null;
	} while (cursor);

	return { allNodes, defaultBranch };
}

function fetchBranches(fullRepoName, openPrs, now, staleDays) {
	const [owner, repo] = fullRepoName.split("/");

	const prByBranch = new Map();
	for (const pr of openPrs) {
		if (pr.headRefName) prByBranch.set(pr.headRefName, pr);
	}

	const { allNodes, defaultBranch } = _fetchBranchNodes(owner, repo);

	const skipSet = new Set(["main", "master", "develop", "dev", defaultBranch]);
	const candidates = allNodes.filter((n) => !skipSet.has(n.name));

	const branches = [];
	for (const node of candidates) {
		const lastCommitDate = node.target?.committedDate || null;
		const author = node.target?.author?.user?.login || node.target?.author?.name || null;
		const ageInDays = lastCommitDate
			? Math.floor((now - new Date(lastCommitDate)) / (1000 * 60 * 60 * 24))
			: null;
		const isStale = ageInDays !== null && ageInDays >= staleDays;
		const associatedPr = prByBranch.get(node.name) || null;

		let aheadBy = null;
		try {
			const cmpRaw = execFileSync(
				"gh",
				["api", `repos/${owner}/${repo}/compare/${defaultBranch}...${node.name}`],
				{ encoding: "utf8" }
			);
			aheadBy = JSON.parse(cmpRaw).ahead_by;
		} catch (_) {
			// branch may have been deleted or is already merged
		}

		const category = isStale ? "stale" : (!associatedPr ? "noPr" : "active");

		branches.push({
			name: node.name,
			author,
			lastCommitDate,
			ageInDays,
			aheadBy,
			isStale,
			category,
			associatedPr: associatedPr
				? { number: associatedPr.number, title: associatedPr.title, url: associatedPr.url }
				: null
		});
	}

	branches.sort((a, b) => (b.ageInDays ?? 0) - (a.ageInDays ?? 0));

	return { defaultBranch, branches };
}

module.exports = {
	fetchOpenPrs,
	fetchBranches
};
