const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcEncounterMemory = require("./entities/npcEncounterMemory");

worldManager.initialize();

const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");

npcManager.initializeNPCBrain(elder);
npcManager.initializeNPCBrain(guard);

const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

// RECORD THE FIRST ENCOUNTER.
npcEncounterMemory.recordEncounter(elder, player);

// TEST RECOGNITION.
let memory = npcEncounterMemory.recognizeEntity(elder, player.id);

if (!memory || memory.encounterCount !== 1) {
	throw new Error("Recognition of a known entity failed.");
}

console.log("TEST PASSED: NPC recognised a previously encountered entity.");

// TEST UNKNOWN ENTITY.
memory = npcEncounterMemory.recognizeEntity(elder, "player:unknown");

if (memory !== null) {
	throw new Error("Unknown entity was incorrectly recognised.");
}

console.log("TEST PASSED: Unknown entity was not recognised.");

// TEST INDEPENDENT NPC MEMORY.
memory = npcEncounterMemory.recognizeEntity(guard, player.id);

if (memory !== null) {
	throw new Error("Guard incorrectly inherited the Elder's memory.");
}

console.log("TEST PASSED: NPC memories remain independent.");

console.log("\nALL NPC RECOGNITION TESTS PASSED.");

npcManager.stop();
