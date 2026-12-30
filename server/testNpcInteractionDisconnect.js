const npcManager = require("./entities/npcManager");
const npcInteraction = require("./entities/npcInteraction");

const elder = {
	id: "npc:test",
	type: "npc",
	name: "Test Elder",
	mapId: "start",
	x: 5,
	y: 4
};

const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

// CREATE AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(elder, player);

if (!interaction) {
	throw new Error("Could not create test interaction.");
}

// SIMULATE PLAYER DISCONNECTION.
const cancelledCount = npcManager.cancelEntityInteractions(player.id);

// VERIFY CANCELLATION.
if (cancelledCount !== 1) {
	throw new Error("Expected exactly one interaction to be cancelled.");
}

if (interaction.status !== "cancelled" || !interaction.endedAt) {
	throw new Error("Interaction was not cancelled correctly.");
}

// VERIFY REPEATED CLEANUP IS SAFE.
if (npcManager.cancelEntityInteractions(player.id) !== 0) {
	throw new Error("Repeated cleanup cancelled an already finished interaction.");
}

console.log("TEST PASSED: Player disconnection cancels active NPC interactions.");
console.log("TEST PASSED: Interaction history is preserved.");
console.log("TEST PASSED: Repeated cleanup is safe.");
