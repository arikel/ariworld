// ARIWORLD NPC MESSAGE DECISION TEST

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const npcMessageHandler = require("./entities/npcMessageHandler");
const npcDecisionMaker = require("./entities/npcDecisionMaker");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

// INITIALIZE NPC BRAINS.
npcManager.initializeNPCBrain(elder);
npcManager.initializeNPCBrain(guard);
npcManager.initializeNPCBrain(villager);

// CREATE A SIGHTING REPORT.
const message = {
	id: "message:test",
	senderId: guard.id,
	recipientId: elder.id,
	type: "report_sighting",
	priority: 5,
	data: {
		entityName: "Unknown Visitor",
		mapId: "start",
		x: 12,
		y: 6
	}
};

// TEST EACH NPC'S DECISION.
for (const npc of [elder, guard, villager]) {

	const interpretation = npcMessageHandler.handleMessage(
		npc,
		message
	);

	const brain = npcManager.getBrain(npc.id);

	const decision = npcDecisionMaker.evaluateMessage(
		npc,
		message,
		interpretation,
		brain
	);

	console.log(`\n${npc.name}:`);
	console.log("Interpretation:", interpretation.reaction);
	console.log("Decision:", decision?.decision);
	console.log("Reason:", decision?.reason);
}
