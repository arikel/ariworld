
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

// ADD THE PLAYER TO THE WORLD.
if (!worldManager.addEntity(player)) {
	throw new Error("Could not add test player.");
}

// CREATE THE FIRST INTERACTION.
const firstInteraction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!firstInteraction) {
	throw new Error("Could not create first interaction.");
}

// MOVE THE PLAYER WHILE REMAINING WITHIN INTERACTION RANGE.
worldManager.updateEntityPosition(
	player.id,
	"start",
	5,
	5
);

// VALIDATE THE INTERACTION.
if (!npcInteraction.validateInteraction(firstInteraction.id)) {
	throw new Error("Nearby interaction was incorrectly cancelled.");
}

console.log("TEST PASSED: Interaction remains active within range.");

// MOVE THE PLAYER TOO FAR AWAY.
worldManager.updateEntityPosition(
	player.id,
	"start",
	15,
	10
);

// VALIDATE AGAIN.
if (npcInteraction.validateInteraction(firstInteraction.id)) {
	throw new Error("Distant interaction was incorrectly accepted.");
}

if (firstInteraction.status !== "cancelled") {
	throw new Error("Distant interaction was not cancelled.");
}

console.log("TEST PASSED: Movement beyond range cancels interaction.");

// VERIFY INTERACTION HISTORY.
if (
	npcInteraction.getInteraction(firstInteraction.id).status !== "cancelled"
) {
	throw new Error("Cancelled interaction history was lost.");
}

console.log("TEST PASSED: Movement cancellation preserves history.");

// CREATE A SECOND INTERACTION.
worldManager.updateEntityPosition(
	player.id,
	"start",
	6,
	4
);

const secondInteraction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!secondInteraction) {
	throw new Error("Could not create second interaction.");
}

// SIMULATE A MAP TRANSITION.
const cancelledCount = npcInteraction.cancelEntityInteractions(
	player.id
);

if (cancelledCount !== 1) {
	throw new Error("Map transition did not cancel the interaction.");
}

if (secondInteraction.status !== "cancelled") {
	throw new Error("Map transition interaction cancellation failed.");
}

console.log("TEST PASSED: Map transition cancels active interaction.");

// VERIFY SECOND INTERACTION HISTORY.
if (
	npcInteraction.getInteraction(secondInteraction.id).status !== "cancelled"
) {
	throw new Error("Map transition cancellation history was lost.");
}

console.log("TEST PASSED: Map transition preserves interaction history.");

console.log("\nALL INTERACTION MOVEMENT TESTS PASSED.");
