const worldManager = require("./worldManager");
const npcInteraction = require("./entities/npcInteraction");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Village Elder was not found.");
}

// CREATE A TEST PLAYER.
const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

if (!worldManager.addEntity(player)) {
	throw new Error("Could not add test player.");
}

// TEST PLAYER LEAVING THE MAP.
const playerInteraction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!playerInteraction) {
	throw new Error("Could not create player interaction.");
}

// CANCEL BEFORE THE PLAYER LEAVES.
const playerCancelled = npcInteraction.cancelEntityInteractions(
	player.id
);

if (playerCancelled !== 1) {
	throw new Error("Player map change did not cancel interaction.");
}

if (playerInteraction.status !== "cancelled") {
	throw new Error("Player interaction was not cancelled.");
}

console.log("TEST PASSED: Player map change cancels interaction.");

if (
	npcInteraction.getInteraction(playerInteraction.id).status !== "cancelled"
) {
	throw new Error("Player interaction history was lost.");
}

console.log("TEST PASSED: Player map change preserves history.");

// TEST NPC LEAVING THE MAP.
const npcInteractionRecord = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!npcInteractionRecord) {
	throw new Error("Could not create NPC interaction.");
}

// CANCEL BEFORE THE NPC LEAVES.
const npcCancelled = npcInteraction.cancelEntityInteractions(
	elder.id
);

if (npcCancelled !== 1) {
	throw new Error("NPC map change did not cancel interaction.");
}

if (npcInteractionRecord.status !== "cancelled") {
	throw new Error("NPC interaction was not cancelled.");
}

console.log("TEST PASSED: NPC map change cancels interaction.");

if (
	npcInteraction.getInteraction(npcInteractionRecord.id).status !== "cancelled"
) {
	throw new Error("NPC interaction history was lost.");
}

console.log("TEST PASSED: NPC map change preserves history.");

console.log("\nALL INTERACTION MAP CHANGE TESTS PASSED.");
