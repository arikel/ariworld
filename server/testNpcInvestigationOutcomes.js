const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcInvestigation = require("./entities/npcInvestigation");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const npc = worldManager.getEntity("npc:1", "start");

if (!npc) {
	throw new Error("Village Elder not found.");
}

// INITIALIZE THE NPC BRAIN.
npcManager.initializeNPCBrain(npc);

// ADD A TEST ENTITY AT THE INVESTIGATION LOCATION.
const testEntity = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4,
	movement: {
		moving: false,
		direction: "down"
	},
	data: {}
};

if (!worldManager.addEntity(testEntity)) {
	throw new Error("Could not add test entity.");
}

// CREATE AN INVESTIGATION.
const investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 6,
	y: 4,
	startedAt: Date.now(),
	duration: 5000
};

// EXAMINE THE LOCATION.
const result = npcInvestigation.examineLocation(
	npc,
	investigation
);

console.log("Investigation result:", result);
console.log("Discovered entities:", result.discoveredEntities);

// VERIFY THE RESULT.
if (
	!result ||
	result.discoveredEntities.length !== 1 ||
	result.discoveredEntities[0].id !== "player:test"
) {
	throw new Error("NPC investigation outcome test failed.");
}

console.log("TEST PASSED: NPC discovered an entity at the investigation location.");


// SIMULATE AN ACTIVE INVESTIGATION.
const brain = npcManager.getBrain(npc.id);

brain.investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 6,
	y: 4,
	startedAt: Date.now() - 6000,
	duration: 5000
};

// FINISH THE INVESTIGATION.
const completed = npcManager.updateNPCInvestigation(npc.id);

console.log("Investigation completed:", completed);
console.log(
	"Stored investigation results:",
	brain.awareness.investigationResults
);

// VERIFY THE DISCOVERY.
if (
	!completed ||
	!brain.awareness.investigationResults ||
	brain.awareness.investigationResults.length !== 1 ||
	brain.awareness.investigationResults[0].discoveredEntities[0]?.id !== "player:test"
) {
	throw new Error("Investigation memory test failed.");
}

console.log("TEST PASSED: NPC stored its investigation discovery.");

