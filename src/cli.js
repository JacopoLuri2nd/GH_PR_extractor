const path = require("path");
const { Command } = require("commander");
const { version } = require("../package.json");
const { CONFIG_PATH } = require("./constants");
const { loadConfig } = require("./config");
const { runExtraction } = require("./runner");

function resolveMdOutputPath(mdOptionValue) {
	if (mdOptionValue === undefined) return null;
	const mdArg = typeof mdOptionValue === "string" ? mdOptionValue : "open_prs_summary.md";
	return path.isAbsolute(mdArg) ? mdArg : path.join(process.cwd(), mdArg);
}

function runCli(argv) {
	const program = new Command();

	program
		.name("prex")
		.description("Fetch all open PRs across a group of GitHub repositories")
		.version(version, "-V, --version")
		.option("-g, --group <name>", "repository group to query (key in repos_to_fetch.json)", "IL")
		.option(
			"-m, --md [path]",
			"write the Markdown summary to file instead of printing it in console; " +
			"optional value sets the output path (default: open_prs_summary.md in current dir)"
		)
		.helpOption("-h, --help", "display help");

	program.parse(argv);
	const opts = program.opts();
	const mdOutputPath = resolveMdOutputPath(opts.md);

	const config = loadConfig(CONFIG_PATH);
	const projects = config[opts.group];

	if (!Array.isArray(projects)) {
		console.error(`Error: group '${opts.group}' not found in repos_to_fetch.json or is not an array.`);
		process.exit(1);
	}
	if (!config.repoUrlTemplate) {
		console.error("Error: missing 'repoUrlTemplate' in repos_to_fetch.json.");
		process.exit(1);
	}

	const { markdownReport } = runExtraction({
		group: opts.group,
		repoUrlTemplate: config.repoUrlTemplate,
		projects,
		mdOutputPath,
		logger: (message) => console.error(message)
	});

	if (!mdOutputPath) {
		console.log(markdownReport);
	}
}

module.exports = {
	runCli
};
