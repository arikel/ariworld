// Daily routines for Ariworld NPCs.

const routines = {
	elder: [
		{ hour: 0,  activity: "rest" },
		{ hour: 6,  activity: "wander" },
		{ hour: 7,  activity: "work" },
		{ hour: 12, activity: "wander" },
		{ hour: 17, activity: "work" },
		{ hour: 21, activity: "rest" }
	]
};

// Find the scheduled activity for a given hour.
function getScheduledActivity(role, hour) {

	const routine = routines[role];

	if (!routine || !Number.isInteger(hour) ||
		hour < 0 || hour > 23) {
		return null;
	}

	let activity = null;

	for (const entry of routine) {

		if (entry.hour > hour) break;

		activity = entry.activity;
	}

	return activity;
}

// TEMPORARY COMPATIBILITY WITH THE EXISTING STATE-BASED ROUTINE SYSTEM.
function getScheduledState(role, hour) {

	const activities = {
		rest: "resting",
		wander: "wandering",
		work: "working"
	};

	const activity = getScheduledActivity(role, hour);

	return activities[activity] || null;
}

module.exports = {
	routines,
	getScheduledActivity,
	getScheduledState
};
