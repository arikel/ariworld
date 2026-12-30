const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcInteraction = require("./entities/npcInteraction");
const entityFactory = require("./entities/entityFactory");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const npc = worldManager.getEntity("npc:1", "start");

if (!npc) {
	throw new Error("Village Elder not found.");
}

// CREATE A TEST PLAYER.
const player = entityFactory.createEntity({
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: npc.x + 1,
	y: npc.y
});

// REGISTER THE PLAYER.
worldManager.addEntity(player);


// TEST 1: NEARBY PLAYER CAN START AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(npc, player);

if (!interaction) {
	throw new Error("Nearby interaction was rejected.");
}

console.log("TEST PASSED: Nearby player can interact.");


// TEST 2: DUPLICATE INTERACTION IS REJECTED.
const duplicate = npcInteraction.initiateInteraction(npc, player);

if (duplicate !== null) {
	throw new Error("Duplicate interaction was accepted.");
}

console.log("TEST PASSED: Duplicate interaction rejected.");


// TEST 3: DISTANT PLAYER CANNOT BE FOUND NEARBY.
player.x = npc.x + 5;

const nearbyTarget = npcInteraction.findNearbyTarget(
	npc,
	player.id,
	1
);

if (nearbyTarget !== null) {
	throw new Error("Distant player was considered nearby.");
}

console.log("TEST PASSED: Distant player cannot be found nearby.");


// TEST 4: MOVING AWAY INVALIDATES AN ACTIVE INTERACTION.
const stillValid = npcInteraction.validateInteraction(interaction.id);

if (stillValid) {
	throw new Error("Interaction remained valid after player moved away.");
}

console.log("TEST PASSED: Moving away cancels interaction.");


// CLEAN UP.
worldManager.removeEntity(player.id, player.mapId);
npcManager.stop();

console.log("\nALL PLAYER-NPC INTERACTION TESTS PASSED.");
