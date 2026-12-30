const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcStateMachine = require("./entities/npcStateMachine");
const npcRoutines = require("./entities/npcRoutines");
const worldClock = require("./world/worldClock");
// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE GUARD.
const npc = worldManager.getEntity("npc:1", "start");
if (!npc) {
	throw new Error("Village Guard not found.");
}

// INITIALIZE THE GUARD'S BRAIN.
npcManager.initializeNPCBrain(npc);

const brain = npcManager.getBrain(npc.id);

// PUT THE GUARD INTO THE WORKING STATE.
npcStateMachine.transition(brain, "start_working");
//npcStateMachine.transition(brain, "start_travelling");
// CREATE A TEST INVESTIGATION.
brain.investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 7,
	y: 6,
	startedAt: Date.now() - 6000,
	duration: 5000
};

// TEST COMPLETION.
const completed = npcManager.updateNPCInvestigation(npc.id);

console.log("Investigation completed:", completed);
console.log("Investigation cleared:", brain.investigation === null);
console.log("Final NPC state:", brain.state);

const currentTime = worldClock.getTime();
const expectedState = npcRoutines.getScheduledState(
	npc.data.role,
	currentTime.hour
);

console.log("NPC role:", npc.data.role);
console.log("Current game hour:", currentTime.hour);
console.log("Expected scheduled state:", expectedState);
console.log("Actual brain state:", brain.state);

if (
	!completed ||
	brain.investigation !== null ||
	brain.state !== expectedState
) {
	throw new Error("NPC investigation test failed.");
}

console.log("TEST PASSED: NPC investigation completed successfully.");
