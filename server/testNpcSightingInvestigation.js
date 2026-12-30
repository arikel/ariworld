// ARIWORLD NPC SIGHTING INVESTIGATION TEST

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityMessageManager = require("./world/entityMessageManager");

worldManager.initialize();

const guard = worldManager.getEntity("npc:2", "start");

if (!guard) {
	throw new Error("Village Guard not found.");
}

npcManager.start();

try {
	entityMessageManager.sendMessage({
		senderId: "player:test",
		recipientId: guard.id,
		type: "report_sighting",
		priority: 5,
		data: {
			entityName: "Unknown Visitor",
			mapId: "start",
			x: 12,
			y: 6
		}
	});

	const brain = npcManager.getBrain(guard.id);

	if (
		!brain?.goal ||
		brain.goal.type !== "go_to_location" ||
		brain.goal.target.mapId !== "start" ||
		brain.goal.target.x !== 12 ||
		brain.goal.target.y !== 6
	) {
		throw new Error("Guard did not receive the expected investigation goal.");
	}

	console.log("TEST PASSED: Guard accepted the sighting and received an investigation goal.");

} finally {
	npcManager.stop();
}
