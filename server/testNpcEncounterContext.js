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

// RECORD FIRST ENCOUNTER.
npcEncounterMemory.recordEncounter(elder, player);

let memory = npcEncounterMemory.recognizeEntity(elder, player.id);

if (
	memory.lastEncounterContext !== "sighting" ||
	memory.mapId !== "start" ||
	memory.x !== 6 ||
	memory.y !== 4
) {
	throw new Error("Initial encounter context test failed.");
}

console.log("TEST PASSED: Initial encounter context and location recorded.");

// UPDATE LOCATION AND CONTEXT.
player.mapId = "whispering_woods";
player.x = 8;
player.y = 7;

npcEncounterMemory.recordEncounter(elder, player, "investigation");

memory = npcEncounterMemory.recognizeEntity(elder, player.id);

if (
	memory.lastEncounterContext !== "investigation" ||
	memory.mapId !== "whispering_woods" ||
	memory.x !== 8 ||
	memory.y !== 7
) {
	throw new Error("Updated encounter context test failed.");
}

console.log("TEST PASSED: Latest encounter context and location updated.");

// CHECK ENCOUNTER HISTORY.
if (
	memory.encounterCount !== 2 ||
	!memory.firstEncounterAt ||
	!memory.lastEncounterAt
) {
	throw new Error("Encounter history preservation test failed.");
}

console.log("TEST PASSED: Encounter history preserved.");

console.log("\nALL NPC ENCOUNTER CONTEXT TESTS PASSED.");

npcManager.stop();
