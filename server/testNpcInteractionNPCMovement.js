const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcInteraction = require("./entities/npcInteraction");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Village Elder was not found.");
}

// INITIALIZE THE ELDER'S BRAIN.
if (!npcManager.initializeNPCBrain(elder)) {
	throw new Error("Could not initialize Village Elder's brain.");
}

const brain = npcManager.getBrain(elder.id);

if (!brain) {
	throw new Error("Village Elder's brain was not found.");
}

// CREATE A TEST PLAYER.
const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 5,
	y: 5
};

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

// GIVE THE ELDER A TEST MOVEMENT GOAL.
brain.goal = {
	id: "test:goal",
	type: "go_to_location",
	status: "active",
	target: {
		mapId: "start",
		x: 5,
		y: 5
	},
	path: [
		{ x: 5, y: 5 }
	],
	pathIndex: 0
};

// MOVE THE ELDER ONE TILE.
const firstMove = npcManager.moveNPCAlongPath(
	elder.id,
	"start"
);

if (!firstMove) {
	throw new Error("Elder's first movement failed.");
}

// CHECK THAT THE INTERACTION REMAINS ACTIVE.
if (!npcInteraction.validateInteraction(interaction.id)) {
	throw new Error("Nearby interaction was incorrectly cancelled.");
}

console.log("TEST PASSED: NPC movement within range preserves interaction.");

// MOVE THE ELDER OUTSIDE INTERACTION RANGE.// MOVE THE ELDER OUTSIDE INTERACTION RANGE.
brain.goal.path = [
	{ x: 6, y: 5 },
	{ x: 7, y: 5 }
];

brain.goal.pathIndex = 0;

// MOVE ONE TILE.
const secondMove = npcManager.moveNPCAlongPath(
	elder.id,
	"start"
);

if (!secondMove) {
	throw new Error("Elder's second movement failed.");
}

// MOVE ANOTHER TILE.
const thirdMove = npcManager.moveNPCAlongPath(
	elder.id,
	"start"
);

if (!thirdMove) {
	throw new Error("Elder's third movement failed.");
}

// CHECK THAT THE INTERACTION WAS CANCELLED.
if (interaction.status !== "cancelled") {
	throw new Error("NPC movement did not cancel distant interaction.");
}

console.log("TEST PASSED: NPC movement beyond range cancels interaction.");

// VERIFY INTERACTION HISTORY.
if (
	npcInteraction.getInteraction(interaction.id).status !== "cancelled"
) {
	throw new Error("Cancelled interaction history was lost.");
}

console.log("TEST PASSED: NPC movement cancellation preserves history.");

console.log("\nALL NPC INTERACTION MOVEMENT TESTS PASSED.");
