const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const soundManager = require("./entities/soundManager");
const npcGoalExecutor = require("./entities/npcGoalExecutor");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const npc = worldManager.getEntity("npc:1", "start");

if (!npc) {
	throw new Error("Village Elder not found.");
}

// INITIALIZE THE NPC BRAIN.
npcManager.initializeNPCBrain(npc);

const brain = npcManager.getBrain(npc.id);

if (!brain) {
	throw new Error("NPC brain not found.");
}

console.log("NPC:", npc.name);
console.log("Position:", npc.x, npc.y);
console.log("Initial state:", brain.state);

// ASSIGN THE ORIGINAL GOAL.
const originalGoal = {
	type: "go_to_location",
	target: {
		mapId: "start",
		x: 7,
		y: 6
	},
	priority: 1
};

const assigned = npcManager.assignGoal(npc.id, originalGoal);

if (!assigned) {
	throw new Error("Could not assign original goal.");
}

console.log("Goal assigned:", assigned);
console.log("Active goal:", brain.goal.target);
console.log("NPC state:", brain.state);

// EMIT FOOTSTEPS NEAR THE VILLAGE ELDER.
const listeners = soundManager.emitSound({
	type: "footsteps",
	mapId: "start",
	x: 6,
	y: 4,
	intensity: 6,
	sourceId: "player:test"
});

console.log("Sound listeners:", listeners);
console.log("Active goal:", brain.goal.target);
console.log("Sound source:", brain.goal.sourceSoundId);
console.log("Suspended goals:", brain.suspendedGoals.length);
console.log("NPC state:", brain.state);

// MOVE THE NPC TOWARDS THE SOUND LOCATION.
const movement = require("./entities/npcManager");

// CALCULATE THE PATH TO THE SOUND LOCATION.
const currentNPC = worldManager.getEntity(npc.id, "start");

const goalResult = npcGoalExecutor.updateNPCGoal(
	currentNPC,
	brain
);

console.log("Goal execution result:", goalResult);
console.log("Calculated path:", brain.goal.path);
const updated = movement.moveNPCAlongPath(
	npc.id,
	"start",
	updatedNPC => {
		console.log(
			"NPC moved to:",
			updatedNPC.x,
			updatedNPC.y
		);
	}
);

console.log("Movement successful:", updated);
console.log("Current position:", npc.x, npc.y);
console.log("Path index:", brain.goal.pathIndex);

// PROCESS ARRIVAL AT THE SOUND LOCATION.
const arrivalResult = npcManager.updateNPCGoal(
	npc.id,
	"start",
	updatedNPC => {
		console.log("NPC stopped at:", updatedNPC.x, updatedNPC.y);
	}
);

console.log("Arrival result:", arrivalResult);
console.log("Investigation:", brain.investigation);
console.log("NPC state:", brain.state);
console.log("Active goal:", brain.goal);
console.log("Suspended goals:", brain.suspendedGoals.length);

// SIMULATE FIVE SECONDS PASSING.
brain.investigation.startedAt = Date.now() - 6000;

// FINISH THE INVESTIGATION.
const investigationCompleted = npcManager.updateNPCInvestigation(npc.id);

console.log("Investigation completed:", investigationCompleted);
console.log("Investigation cleared:", brain.investigation === null);
console.log("Resumed goal:", brain.goal?.target);
console.log("Suspended goals:", brain.suspendedGoals.length);
console.log("NPC state:", brain.state);

// CALCULATE THE PATH TO THE ORIGINAL DESTINATION.
const resumedNPC = worldManager.getEntity(npc.id, "start");

const resumedResult = npcGoalExecutor.updateNPCGoal(
	resumedNPC,
	brain
);

console.log("Resumed goal result:", resumedResult);
console.log("Resumed path:", brain.goal.path);

// CONTINUE MOVEMENT.
const resumedMovement = npcManager.moveNPCAlongPath(
	npc.id,
	"start",
	updatedNPC => {
		console.log("NPC continued to:", updatedNPC.x, updatedNPC.y);
	}
);

const finalNPC = worldManager.getEntity(npc.id, "start");

console.log("Movement successful:", resumedMovement);
console.log("Final position:", finalNPC.x, finalNPC.y);

