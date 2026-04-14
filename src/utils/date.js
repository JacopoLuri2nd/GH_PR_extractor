function buildTimestamp(date) {
	const pad = (n) => String(n).padStart(2, "0");
	return (
		`${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}` +
		`_${pad(date.getUTCHours())}-${pad(date.getUTCMinutes())}`
	);
}

function toEuDate(isoString) {
	if (!isoString || isoString === "-") return "-";
	const d = new Date(isoString);
	const dd = String(d.getUTCDate()).padStart(2, "0");
	const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
	const yyyy = d.getUTCFullYear();
	return `${dd}/${mm}/${yyyy}`;
}

module.exports = {
	buildTimestamp,
	toEuDate
};
