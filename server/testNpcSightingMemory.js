// ARIWORLD NPC SIGHTING MEMORY TEST

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcSightingMemory = require("./entities/npcSightingMemory");

worldManager.initialize();

const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");

npcManager.initializeNPCBrain(elder);
npcManager.initializeNPCBrain(guard);

// CREATE A REPORTED SIGHTING.
const message = {
	id: "message:test",
	senderId: "player:test",
	type: "report_sighting",
	timestamp: Date.now(),
	data: {
		entityId: "player:unknown",
		entityName: "Unknown Visitor",
		mapId: "start",
		x: 12,
		y: 6
	}
};

// RECORD THE SIGHTING FOR THE ELDER.
const elderMemory = npcSightingMemory.rememberSighting(
	elder,
	message
);

if (!elderMemory || elderMemory.x !== 12 || elderMemory.y !== 6) {
	throw new Error("Elder did not remember the reported sighting.");
}

console.log("TEST PASSED: Elder remembered the sighting.");

// REPORT THE SAME ENTITY AT A NEW LOCATION.
const updatedMessage = {
	...message,
	id: "message:test:2",
	data: {
		...message.data,
		x: 13,
		y: 7
	}
};

npcSightingMemory.rememberSighting(elder, updatedMessage);

const updatedMemory = npcManager.getBrain(elder.id)
	.awareness.reportedSightings.get("player:unknown");

if (
	updatedMemory.x !== 13 ||
	updatedMemory.y !== 7 ||
	npcManager.getBrain(elder.id).awareness.reportedSightings.size !== 1
) {
	throw new Error("Repeated sighting did not update existing memory.");
}

console.log("TEST PASSED: Repeated sighting updated existing memory.");

// VERIFY THAT THE GUARD HAS INDEPENDENT MEMORY.
const guardMemory = npcSightingMemory.rememberSighting(
	guard,
	message
);

if (
	!guardMemory ||
	npcManager.getBrain(guard.id).awareness.reportedSightings.size !== 1
) {
	throw new Error("Guard did not maintain independent sighting memory.");
}

if (
	npcManager.getBrain(elder.id).awareness.reportedSightings.get("player:unknown").x !== 13
) {
	throw new Error("Guard's memory affected the Elder's memory.");
}

console.log("TEST PASSED: NPC sighting memories are independent.");

console.log("\nALL SIGHTING MEMORY TESTS PASSED.");
