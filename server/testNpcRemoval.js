const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityMessageManager = require("./world/entityMessageManager");
const npcInteraction = require("./entities/npcInteraction");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE VILLAGE ELDER.
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
	throw new Error("Village Elder was not found.");
}

// INITIALIZE THE ELDER'S BRAIN.
npcManager.initializeNPCBrain(elder);

if (!npcManager.getBrain(elder.id)) {
	throw new Error("Could not initialize Elder's brain.");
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

// START AN INTERACTION WITH THE ELDER.
const interaction = npcInteraction.initiateInteraction(
	elder,
	player
);

if (!interaction) {
	throw new Error("Could not create test interaction.");
}

console.log("TEST PASSED: Active interaction created.");

// START THE NPC MANAGER.
npcManager.start(() => {});

// VERIFY THAT THE ELDER HAS A TIMER.
if (!npcManager.scheduleNPC) {
	throw new Error("NPC scheduling function is unavailable.");
}

// REMOVE THE ELDER.
const removed = npcManager.removeNPC(elder.id, elder.mapId);

if (!removed) {
	throw new Error("NPC removal failed.");
}

// VERIFY WORLD ENTITY REMOVAL.
if (worldManager.getEntity(elder.id, elder.mapId)) {
	throw new Error("NPC still exists in the world.");
}

// VERIFY BRAIN REMOVAL.
if (npcManager.getBrain(elder.id)) {
	throw new Error("NPC brain was not removed.");
}

// VERIFY ACTIVE INTERACTION WAS CANCELLED.
if (
	interaction.status !== "cancelled" ||
	!interaction.endedAt
) {
	throw new Error("NPC removal did not cancel its active interaction.");
}

// VERIFY INTERACTION HISTORY WAS PRESERVED.
const storedInteraction = npcInteraction.getInteraction(interaction.id);

if (
	!storedInteraction ||
	storedInteraction.status !== "cancelled"
) {
	throw new Error("Cancelled interaction was not preserved in history.");
}

console.log("TEST PASSED: NPC removal cancelled its active interaction.");
console.log("TEST PASSED: Cancelled interaction history was preserved.");



// VERIFY MESSAGE SUBSCRIPTION REMOVAL.
const delivered = entityMessageManager.deliverMessage({
	senderId: "player:test",
	recipientId: elder.id,
	type: "test",
	data: {}
});

if (delivered !== false) {
	throw new Error("Removed NPC still has an active message listener.");
}

// VERIFY REPEATED REMOVAL IS SAFE.
if (npcManager.removeNPC(elder.id, elder.mapId)) {
	throw new Error("Repeated NPC removal unexpectedly succeeded.");
}

// VERIFY OTHER NPCs REMAIN.
if (!worldManager.getEntity("npc:2", "start")) {
	throw new Error("Village Guard was incorrectly removed.");
}

console.log("TEST PASSED: NPC removed from world.");
console.log("TEST PASSED: NPC brain removed.");
console.log("TEST PASSED: NPC message subscription cleaned up.");
console.log("TEST PASSED: Repeated removal safely rejected.");
console.log("TEST PASSED: Other NPCs remain unaffected.");

// STOP REMAINING NPC TIMERS.
npcManager.stop();
