// ARIWORLD NPC SIGHTING DELEGATION TEST

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityMessageManager = require("./world/entityMessageManager");

worldManager.initialize();

const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");

if (!elder || !guard) {
	throw new Error("Required NPCs not found.");
}
/*
// VERIFY THE ELDER REMEMBERED THE ORIGINAL SIGHTING.
const elderMemory = elderBrain.awareness.reportedSightings.get(
	"player:unknown"
);

if (
	!elderMemory ||
	elderMemory.x !== 12 ||
	elderMemory.y !== 6
) {
	throw new Error("Elder did not remember the original sighting.");
}

// VERIFY THE GUARD REMEMBERED THE DELEGATED SIGHTING.
const guardMemory = guardBrain.awareness.reportedSightings.get(
	"player:unknown"
);

if (
	!guardMemory ||
	guardMemory.x !== 12 ||
	guardMemory.y !== 6
) {
	throw new Error("Guard did not remember the delegated sighting.");
}

console.log("TEST PASSED: Elder and Guard independently remembered the sighting.");
*/

npcManager.start();

try {

	entityMessageManager.sendMessage({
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
	});

	const elderBrain = npcManager.getBrain(elder.id);

	if (elderBrain.goal) {
		throw new Error("Elder should initially postpone the report.");
	}

	npcManager.scheduleNPC(elder.id, "start", null, 0);

	setTimeout(() => {

		try {
			const guardBrain = npcManager.getBrain(guard.id);

			if (
				!guardBrain?.goal ||
				guardBrain.goal.type !== "go_to_location" ||
				guardBrain.goal.target.mapId !== "start" ||
				guardBrain.goal.target.x !== 12 ||
				guardBrain.goal.target.y !== 6
			) {
				throw new Error("Guard did not receive the delegated investigation goal.");
			}

			console.log("\nTEST PASSED: Elder successfully delegated the sighting to the Guard.");

		} catch (error) {
			console.error(error);
			process.exitCode = 1;

		} finally {
			npcManager.stop();
		}

	}, 100);

} catch (error) {
	npcManager.stop();
	throw error;
}
