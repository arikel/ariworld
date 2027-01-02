// Daily routines for Ariworld NPCs.
const routines = {
	elder: [
		{ hour: 0,  activity: "rest" },
		{ hour: 6,  activity: "wander" },
		{ hour: 7,  activity: "work" },
		{ hour: 12, activity: "wander" },
		{ hour: 17, activity: "work" },
		{ hour: 21, activity: "rest" }
	],

	"npc:2": [
		{ hour: 0,  activity: "patrol" },
		{ hour: 6,  activity: "rest" },
		{ hour: 12, activity: "patrol" },
		{ hour: 18, activity: "rest" }
	],

	"npc:4": [
		{ hour: 0,  activity: "rest" },
		{ hour: 6,  activity: "patrol" },
		{ hour: 12, activity: "rest" },
		{ hour: 18, activity: "patrol" }
	]
};


// Find the scheduled activity for a given hour.
function getScheduledActivity(role, hour, npcId = null) {

	// USE THE NPC'S INDIVIDUAL ROUTINE FIRST.
	const routine = routines[npcId] || routines[role];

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
		patrol: "wandering",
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
