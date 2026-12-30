const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcAwareness = require("./entities/npcAwareness");

worldManager.initialize();

const npc = worldManager.getEntity("npc:1", "start");

npcManager.initializeNPCBrain(npc);

const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

worldManager.addEntity(player);

const brain = npcManager.getBrain(npc.id);

// FIRST DETECTION.
npcAwareness.updateAwareness(npc.id, "start");

let memory = brain.awareness.encounterHistory.get(player.id);

if (!memory || memory.encounterCount !== 1) {
	throw new Error("First encounter was not recorded.");
}

console.log("TEST PASSED: First encounter recorded.");

// CONTINUED VISIBILITY.
npcAwareness.updateAwareness(npc.id, "start");
npcAwareness.updateAwareness(npc.id, "start");

memory = brain.awareness.encounterHistory.get(player.id);

if (memory.encounterCount !== 1) {
	throw new Error("Continued visibility incorrectly increased encounter count.");
}

console.log("TEST PASSED: Continued visibility did not create new encounters.");

// LEAVE SIGHT.
worldManager.updateEntityPosition(
	player.id,
	"start",
	15,
	10
);

npcAwareness.updateAwareness(npc.id, "start");

const knownMemory = brain.awareness.knownEntities.get(player.id);

if (!knownMemory || knownMemory.visible !== false) {
	throw new Error("Entity was not marked as no longer visible.");
}

console.log("TEST PASSED: Disappearance correctly updated visibility.");

// RETURN TO SIGHT.
worldManager.updateEntityPosition(
	player.id,
	"start",
	6,
	4
);

npcAwareness.updateAwareness(npc.id, "start");

memory = brain.awareness.encounterHistory.get(player.id);

if (memory.encounterCount !== 2) {
	throw new Error("Returning entity was not recognised as a new encounter.");
}

console.log("TEST PASSED: Returning entity created a new encounter.");

console.log("\nALL ENCOUNTER AWARENESS TESTS PASSED.");

npcManager.stop();
