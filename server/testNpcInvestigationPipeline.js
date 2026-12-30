const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Could not find Village Elder.");
}

// INITIALIZE THE ELDER'S BRAIN.
npcManager.initializeNPCBrain(elder);

const brain = npcManager.getBrain(elder.id);

// ADD A TEST PLAYER AT THE INVESTIGATION LOCATION.
const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

worldManager.addEntity(player);

// START A COMPLETED INVESTIGATION.
brain.investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 6,
	y: 4,
	startedAt: Date.now() - 6000,
	duration: 5000
};

// COMPLETE THE INVESTIGATION.
const completed = npcManager.updateNPCInvestigation(elder.id);

console.log("Investigation completed:", completed);

console.log(
	"Stored outcomes:",
	brain.awareness.investigationResults
);

console.log(
	"Stored interpretations:",
	brain.awareness.investigationInterpretations
);

console.log(
	"Stored decisions:",
	brain.awareness.investigationDecisions
);

// VERIFY THE COMPLETE PIPELINE.
if (
	!completed ||
	brain.awareness.investigationResults?.length !== 1 ||
	brain.awareness.investigationInterpretations?.length !== 1 ||
	brain.awareness.investigationDecisions?.length !== 1 ||
	brain.awareness.investigationDecisions[0].decision !== "accept"
) {
	throw new Error("NPC investigation pipeline test failed.");
}

console.log(
	"TEST PASSED: Investigation, interpretation and decision pipeline works."
);
