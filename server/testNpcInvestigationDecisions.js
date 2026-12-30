const worldManager = require("./worldManager");
const npcDecisionMaker = require("./entities/npcDecisionMaker");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

if (!elder || !guard || !villager) {
	throw new Error("Could not find all three NPCs.");
}

// CREATE A SHARED INVESTIGATION OUTCOME.
const outcome = {
	mapId: "start",
	x: 6,
	y: 4,
	discoveredEntities: [
		{
			id: "player:test",
			name: "Test Player",
			type: "player"
		}
	],
	examinedAt: Date.now()
};

// CREATE ROLE-BASED INTERPRETATIONS.
const interpretations = [
	{
		subjectId: "player:test",
		subjectName: "Test Player",
		reaction: "offer_help"
	},
	{
		subjectId: "player:test",
		subjectName: "Test Player",
		reaction: "inspect_visitor"
	},
	{
		subjectId: "player:test",
		subjectName: "Test Player",
		reaction: "remain_cautious"
	}
];

// EVALUATE EACH NPC'S DECISION.
const decisions = [
	npcDecisionMaker.evaluateInvestigation(
		elder,
		outcome,
		interpretations[0],
		null
	),
	npcDecisionMaker.evaluateInvestigation(
		guard,
		outcome,
		interpretations[1],
		null
	),
	npcDecisionMaker.evaluateInvestigation(
		villager,
		outcome,
		interpretations[2],
		null
	)
];

console.log("Elder:", decisions[0]);
console.log("Guard:", decisions[1]);
console.log("Villager:", decisions[2]);

// VERIFY THE RESULTS.
if (
	decisions[0]?.decision !== "accept" ||
	decisions[1]?.decision !== "accept" ||
	decisions[2]?.decision !== "accept"
) {
	throw new Error("NPC investigation decision test failed.");
}

// TEST WHETHER A BUSY NPC POSTPONES AN INVESTIGATION DECISION.
const busyBrain = {
	goal: {
		type: "work",
		priority: 3
	}
};

const postponedDecision =
	npcDecisionMaker.evaluateInvestigation(
		elder,
		outcome,
		interpretations[0],
		busyBrain
	);

console.log("Busy Elder:", postponedDecision);

if (postponedDecision?.decision !== "postpone") {
	throw new Error("Busy NPC postponement test failed.");
}

console.log("TEST PASSED: Busy NPC postponed the investigation decision.");

console.log(
	"TEST PASSED: All three NPCs accepted their role-based investigation decisions."
);
