const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcEncounterMemory = require("./entities/npcEncounterMemory");

worldManager.initialize();

const elder = worldManager.getEntity("npc:1", "start");

npcManager.initializeNPCBrain(elder);

const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

// UNKNOWN.
let familiarity = npcEncounterMemory.getFamiliarity(elder, player.id);

if (familiarity !== "unknown") {
	throw new Error("Unknown familiarity test failed.");
}

console.log("TEST PASSED: Unknown entity.");

// FIRST ENCOUNTER.
npcEncounterMemory.recordEncounter(elder, player);

familiarity = npcEncounterMemory.getFamiliarity(elder, player.id);

if (familiarity !== "recognised") {
	throw new Error("Recognised familiarity test failed.");
}

console.log("TEST PASSED: Recognised entity.");

// SECOND ENCOUNTER.
npcEncounterMemory.recordEncounter(elder, player);

familiarity = npcEncounterMemory.getFamiliarity(elder, player.id);

if (familiarity !== "familiar") {
	throw new Error("Familiar familiarity test failed.");
}

console.log("TEST PASSED: Familiar entity.");

// REPEATED ENCOUNTERS.
for (let i = 0; i < 3; i++) {
	npcEncounterMemory.recordEncounter(elder, player);
}

familiarity = npcEncounterMemory.getFamiliarity(elder, player.id);

if (familiarity !== "well_known") {
	throw new Error("Well-known familiarity test failed.");
}

console.log("TEST PASSED: Well-known entity.");

console.log("\nALL NPC FAMILIARITY TESTS PASSED.");

npcManager.stop();
