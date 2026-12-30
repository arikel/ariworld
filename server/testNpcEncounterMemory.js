const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcEncounterMemory = require("./entities/npcEncounterMemory");

worldManager.initialize();

const npc1 = worldManager.getEntity("npc:1", "start");
const npc2 = worldManager.getEntity("npc:2", "start");

npcManager.initializeNPCBrain(npc1);
npcManager.initializeNPCBrain(npc2);

const player = {
	id: "player:test",
	name: "Test Player",
	type: "player",
	mapId: "start",
	x: 6,
	y: 4
};

// FIRST ENCOUNTER.
const first = npcEncounterMemory.recordEncounter(npc1, player);

if (!first || first.encounterCount !== 1) {
	throw new Error("First encounter was not recorded correctly.");
}

console.log("TEST PASSED: First encounter recorded.");

// SECOND ENCOUNTER.
player.x = 8;
player.y = 5;

const second = npcEncounterMemory.recordEncounter(npc1, player);

if (
	!second ||
	second.encounterCount !== 2 ||
	second.x !== 8 ||
	second.y !== 5
) {
	throw new Error("Repeated encounter was not updated correctly.");
}

console.log("TEST PASSED: Repeated encounter updated.");

// INDEPENDENT NPC MEMORY.
const independent = npcEncounterMemory.recordEncounter(npc2, player);

if (!independent || independent.encounterCount !== 1) {
	throw new Error("NPC memories are not independent.");
}

console.log("TEST PASSED: NPC memories are independent.");

// INVALID INPUT.
const invalid = npcEncounterMemory.recordEncounter(npc1, null);

if (invalid !== false) {
	throw new Error("Invalid encounter was not rejected.");
}

console.log("TEST PASSED: Invalid input rejected.");

console.log("\nALL ENCOUNTER MEMORY TESTS PASSED.");

npcManager.stop();
