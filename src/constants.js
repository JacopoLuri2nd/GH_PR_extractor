const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const CONFIG_PATH = path.join(ROOT_DIR, "repos_to_fetch.json");
const HISTORY_DIR = path.join(ROOT_DIR, "history");
const BRANCHES_HISTORY_DIR = path.join(ROOT_DIR, "branches_history");
const STALE_DAYS = 14;

module.exports = {
	ROOT_DIR,
	CONFIG_PATH,
	HISTORY_DIR,
	BRANCHES_HISTORY_DIR,
	STALE_DAYS
};
