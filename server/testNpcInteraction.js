const npcInteraction = require("./entities/npcInteraction");

const elder = {
	id: "npc:1",
	type: "npc",
	name: "Village Elder",
	mapId: "start",
	x: 6,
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

// INITIATE AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(
	elder,
	player
);

console.log("Interaction:", interaction);

// VERIFY THE INTERACTION.
if (
	!interaction ||
	interaction.npcId !== elder.id ||
	interaction.targetId !== player.id ||
	interaction.status !== "started"
) {
	throw new Error("NPC interaction test failed.");
}

// VERIFY INVALID INTERACTIONS.
if (
	npcInteraction.initiateInteraction(null, player) !== null ||
	npcInteraction.initiateInteraction(elder, elder) !== null
) {
	throw new Error("NPC interaction validation test failed.");
}
// TEST NEARBY TARGET DETECTION.
const worldManager = require("./worldManager");

worldManager.initialize();

const worldElder = worldManager.getEntity("npc:1", "start");

const worldPlayer = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 8,
	y: 4
};

worldManager.addEntity(worldPlayer);

const nearbyTarget = npcInteraction.findNearbyTarget(
	worldElder,
	"player:test",
	1
);

console.log("Nearby target:", nearbyTarget);

// THE PLAYER IS TWO TILES AWAY, SO SHOULD NOT BE FOUND.
if (nearbyTarget !== null) {
	throw new Error("NPC proximity test failed.");
}

worldManager.updateEntityPosition(
	"player:test",
	"start",
	6,
	4
);

const adjacentTarget = npcInteraction.findNearbyTarget(
	worldElder,
	"player:test",
	1
);

if (!adjacentTarget) {
	throw new Error("Adjacent target detection failed.");
}

console.log("TEST PASSED: NPC correctly detects nearby visitors.");

console.log("TEST PASSED: NPC interaction was created and validated.");
