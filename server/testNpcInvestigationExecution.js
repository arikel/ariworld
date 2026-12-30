const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcInteraction = require("./entities/npcInteraction");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Could not find Village Elder.");
}

// INITIALIZE THE ELDER'S BRAIN.
npcManager.initializeNPCBrain(elder);

const brain = npcManager.getBrain(elder.id);

// ADD A TEST PLAYER AT THE INVESTIGATION LOCATION.
const player = {
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
};

worldManager.addEntity(player);

// GIVE THE ELDER A COMPLETED INVESTIGATION.
brain.investigation = {
	soundId: "sound:test",
	mapId: "start",
	x: 6,
	y: 4,
	startedAt: Date.now() - 6000,
	duration: 5000
};

// COMPLETE THE INVESTIGATION.
const completed = npcManager.updateNPCInvestigation(elder.id);

console.log("Investigation completed:", completed);
console.log("Elder state:", brain.state);
console.log("Elder goal:", brain.goal);

// VERIFY DECISION EXECUTION.
if (
	!completed ||
	!brain.goal ||
	brain.goal.type !== "go_to_location" ||
	brain.goal.target.mapId !== "start" ||
	brain.goal.target.x !== 6 ||
	brain.goal.target.y !== 4 ||
	brain.goal.targetEntityId !== "player:test" ||
	brain.state !== "travelling"
) {
	throw new Error("NPC investigation execution test failed.");
}
// EXECUTE THE ELDER'S MOVEMENT GOAL.
const goalResult = npcManager.updateNPCGoal(
	elder.id,
	"start"
);

console.log("Initial goal result:", goalResult);

// MOVE THE VISITOR AWAY BEFORE THE ELDER ARRIVES.
worldManager.updateEntityPosition(
	"player:test",
	"start",
	12,
	9
);

// MOVE THE ELDER ALONG HIS PATH.
if (goalResult === "in_progress") {

	const moved = npcManager.moveNPCAlongPath(
		elder.id,
		"start"
	);

	console.log("Movement successful:", moved);
}

// CHECK WHETHER THE ELDER HAS ARRIVED.
const arrivalResult = npcManager.updateNPCGoal(
	elder.id,
	"start"
);

const updatedElder = worldManager.getEntity(
	elder.id,
	"start"
);

console.log("Arrival result:", arrivalResult);
console.log("Final position:", {
	x: updatedElder.x,
	y: updatedElder.y
});

/*
// VERIFY THE ELDER INITIATED AN INTERACTION.
const interactions = brain.awareness.interactions;

console.log("Interactions:", interactions);

if (
	arrivalResult !== "interacting" ||
	!Array.isArray(interactions) ||
	interactions.length !== 1 ||
	interactions[0].npcId !== "npc:1" ||
	interactions[0].targetId !== "player:test" ||
	interactions[0].status !== "started"
) {
	throw new Error("NPC interaction integration test failed.");
}

console.log(
	"TEST PASSED: Village Elder successfully initiated an interaction with the visitor."
);
*/

// VERIFY THE ELDER DID NOT INITIATE AN INTERACTION.
const interactions = brain.awareness.interactions;

console.log("Interactions:", interactions);

if (
	arrivalResult !== "arrived" ||
	interactions !== undefined
) {
	throw new Error("NPC visitor departure test failed.");
}

console.log(
	"TEST PASSED: Elder correctly avoided interacting with a visitor who had moved away."
);

/*
// VERIFY NPC MEMORY AND REGISTRY SHARE THE SAME INTERACTION.
const registeredInteraction = npcInteraction.getInteraction(
	interactions[0].id
);
*/

if (registeredInteraction !== interactions[0]) {
	throw new Error("NPC interaction registry synchronization failed.");
}

console.log(
	"TEST PASSED: NPC memory and interaction registry share the same record."
);

// VERIFY ARRIVAL.
if (
	updatedElder.x !== 6 ||
	updatedElder.y !== 4
) {
	throw new Error("Elder movement test failed.");
}

console.log(
	"TEST PASSED: Village Elder reached the visitor's last known location."
);

console.log(
	"TEST PASSED: Village Elder accepted the offer-help decision and began travelling toward the visitor."
);
