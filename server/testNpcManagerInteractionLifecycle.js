
const npcManager = require("./entities/npcManager");
const npcInteraction = require("./entities/npcInteraction");

// CREATE TEST ENTITIES.
const elder = {
	id: "npc:test",
	type: "npc",
	name: "Test Elder",
	mapId: "start",
	x: 5,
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

// INITIALIZE THE ELDER'S BRAIN.
npcManager.initializeNPCBrain(elder);

const brain = npcManager.getBrain(elder.id);

// START AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!interaction) {
	throw new Error("Could not create test interaction.");
}

// STORE THE INTERACTION IN NPC MEMORY.
brain.awareness.interactions = [interaction];

// COMPLETE THE INTERACTION THROUGH NPC MANAGER.
const completed = npcManager.completeNPCInteraction(interaction.id);

if (
	!completed ||
	interaction.status !== "completed" ||
	!interaction.endedAt
) {
	throw new Error("NPC interaction completion failed.");
}

// VERIFY NPC MEMORY REFLECTS COMPLETION.
if (brain.awareness.interactions[0].status !== "completed") {
	throw new Error("NPC memory did not reflect interaction completion.");
}

// CREATE A SECOND INTERACTION.
const secondInteraction = npcInteraction.initiateInteraction(
	elder,
	{
		id: "player:second",
		type: "player",
		name: "Second Player",
		mapId: "start",
		x: 6,
		y: 4
	}
);

if (!secondInteraction) {
	throw new Error("Could not create second interaction.");
}

// CANCEL THE SECOND INTERACTION THROUGH NPC MANAGER.
const cancelled = npcManager.cancelNPCInteraction(secondInteraction.id);

if (
	!cancelled ||
	secondInteraction.status !== "cancelled" ||
	!secondInteraction.endedAt
) {
	throw new Error("NPC interaction cancellation failed.");
}

// VERIFY FINISHED INTERACTIONS CANNOT BE ENDED AGAIN.
if (
	npcManager.completeNPCInteraction(interaction.id) ||
	npcManager.cancelNPCInteraction(secondInteraction.id)
) {
	throw new Error("Finished interaction was incorrectly modified.");
}

console.log("TEST PASSED: NPC manager completed an interaction.");
console.log("TEST PASSED: NPC memory reflects completion.");
console.log("TEST PASSED: NPC manager cancelled an interaction.");
console.log("TEST PASSED: Finished interactions cannot be ended again.");
