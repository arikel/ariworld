const worldManager = require("./worldManager");
const npcInteraction = require("./entities/npcInteraction");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Village Elder was not found.");
}

// CREATE A TEST PLAYER ENTITY.
const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

// ADD THE PLAYER TO THE WORLD.
if (!worldManager.addEntity(player)) {
	throw new Error("Could not add test player.");
}

// CREATE AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!interaction) {
	throw new Error("Could not create interaction.");
}

// VERIFY THAT THE INTERACTION IS VALID.
if (!npcInteraction.validateInteraction(interaction.id)) {
	throw new Error("Nearby interaction was incorrectly rejected.");
}

console.log("TEST PASSED: Nearby interaction remains active.");

// MOVE THE PLAYER TOO FAR AWAY.
worldManager.updateEntityPosition(
	player.id,
	"start",
	15,
	10
);

// VERIFY THAT THE INTERACTION IS CANCELLED.
if (npcInteraction.validateInteraction(interaction.id)) {
	throw new Error("Distant interaction was incorrectly accepted.");
}

if (interaction.status !== "cancelled") {
	throw new Error("Distant interaction was not cancelled.");
}

console.log("TEST PASSED: Distant interaction was cancelled.");

// VERIFY THAT HISTORY IS PRESERVED.
if (
	npcInteraction.getInteraction(interaction.id).status !== "cancelled"
) {
	throw new Error("Cancelled interaction history was lost.");
}

console.log("TEST PASSED: Cancelled interaction history was preserved.");
