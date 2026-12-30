const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcStateMachine = require("./entities/npcStateMachine");

// INITIALIZE THE WORLD.
worldManager.initialize();

const map = worldManager.getMap("start");

for (const position of [
	{ x: 7, y: 6 },
	{ x: 6, y: 4 }
]) {
	const tileId = map.tiles[position.y][position.x];
	const tileType = map.tileTypes[String(tileId)];

	console.log("Destination:", position);
	console.log("Tile ID:", tileId);
	console.log("Tile type:", tileType);
	console.log("Walkable:", tileType?.walkable);
}

// GET THE VILLAGE ELDER.
const npc = worldManager.getEntity("npc:1", "start");

if (!npc) {
	throw new Error("Village Elder not found.");
}

// INITIALIZE THE ELDER'S BRAIN.
npcManager.initializeNPCBrain(npc);

const brain = npcManager.getBrain(npc.id);

// GIVE THE ELDER AN ORIGINAL GOAL.
const originalGoal = {
	type: "go_to_location",
	target: {
		mapId: "start",
		x: 7,
		y: 6
	},
	priority: 1
};

const npcGoalExecutor = require("./entities/npcGoalExecutor");

console.log("NPC ID:", npc.id);
console.log("Brain exists:", !!brain);
console.log("Initial state:", brain?.state);
console.log("Original goal:", originalGoal);
console.log("Goal type:", originalGoal.type);
console.log("Target map:", worldManager.getMap(originalGoal.target.mapId));
console.log("Goal type supported:", npcGoalExecutor.isValidGoalType(originalGoal.type));
console.log("Goal valid:", npcGoalExecutor.validateGoal(originalGoal));
console.log("Can start travelling:", npcStateMachine.transition(
	{ state: "wandering" },
	"start_travelling"
));

if (!npcManager.assignGoal(npc.id, originalGoal)) {
	throw new Error("Could not assign original goal.");
}

// INTERRUPT THE ORIGINAL GOAL WITH A SOUND INVESTIGATION.
const investigationGoal = {
	type: "go_to_location",
	target: {
		mapId: "start",
		x: 6,
		y: 4
	},
	priority: 5,
	sourceSoundId: "sound:test"
};

if (!npcManager.assignGoal(npc.id, investigationGoal)) {
	throw new Error("Could not assign investigation goal.");
}

console.log("Active goal:", brain.goal.sourceSoundId);
console.log("Suspended goals:", brain.suspendedGoals.length);

// SIMULATE ARRIVAL AND COMPLETION OF THE INVESTIGATION GOAL.
npcStateMachine.completeGoal(brain);
npcStateMachine.transition(brain, "arrived");
npcStateMachine.transition(brain, "start_working");

brain.investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 6,
	y: 4,
	startedAt: Date.now() - 6000,
	duration: 5000
};

// FINISH THE INVESTIGATION.
const completed = npcManager.updateNPCInvestigation(npc.id);

console.log("Investigation completed:", completed);
console.log("Investigation cleared:", brain.investigation === null);
console.log("Resumed goal:", brain.goal?.target);
console.log("Remaining suspended goals:", brain.suspendedGoals.length);
console.log("Final NPC state:", brain.state);

// VERIFY RESULTS.
if (
	!completed ||
	brain.investigation !== null ||
	!brain.goal ||
	brain.goal.target.x !== 7 ||
	brain.goal.target.y !== 6 ||
	brain.suspendedGoals.length !== 0 ||
	brain.state !== "travelling"
) {
	throw new Error("NPC investigation resumption test failed.");
}

console.log("TEST PASSED: NPC resumed its interrupted goal after investigating.");
