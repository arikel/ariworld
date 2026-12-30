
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

// START AN INTERACTION.
const interaction = npcInteraction.initiateInteraction(
	elder,
	player
);

console.log("Created interaction:", interaction);

if (!interaction || interaction.status !== "active") {
	throw new Error("Interaction creation failed.");
}

// VERIFY RETRIEVAL.
const retrieved = npcInteraction.getInteraction(interaction.id);

if (retrieved !== interaction) {
	throw new Error("Interaction retrieval failed.");
}

// PREVENT DUPLICATE INTERACTIONS.
const duplicate = npcInteraction.initiateInteraction(
	elder,
	player
);

if (duplicate !== null) {
	throw new Error("Duplicate interaction was allowed.");
}

// VERIFY ENTITY RETRIEVAL.
const entityInteractions = npcInteraction.getEntityInteractions(
	"player:test"
);

if (entityInteractions.length !== 1) {
	throw new Error("Entity interaction retrieval failed.");
}

// COMPLETE THE INTERACTION.
if (!npcInteraction.completeInteraction(interaction.id)) {
	throw new Error("Interaction completion failed.");
}

if (
	interaction.status !== "completed" ||
	!interaction.endedAt
) {
	throw new Error("Interaction completion state is invalid.");
}

// COMPLETED INTERACTIONS CANNOT BE COMPLETED AGAIN.
if (npcInteraction.completeInteraction(interaction.id)) {
	throw new Error("Completed interaction was completed again.");
}

// CREATE ANOTHER INTERACTION FOR CANCELLATION.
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
	throw new Error("Second interaction creation failed.");
}

// CANCEL THE SECOND INTERACTION.
if (!npcInteraction.cancelInteraction(secondInteraction.id)) {
	throw new Error("Interaction cancellation failed.");
}

if (secondInteraction.status !== "cancelled") {
	throw new Error("Interaction cancellation state is invalid.");
}

// VERIFY BOTH HISTORICAL RECORDS REMAIN AVAILABLE.
const allInteractions = npcInteraction.getEntityInteractions("npc:test");

if (allInteractions.length !== 2) {
	throw new Error("Interaction history retrieval failed.");
}

console.log("TEST PASSED: Interaction creation and duplicate prevention.");
console.log("TEST PASSED: Interaction retrieval.");
console.log("TEST PASSED: Interaction completion.");
console.log("TEST PASSED: Interaction cancellation.");
console.log("TEST PASSED: Interaction history preservation.");
