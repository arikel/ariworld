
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

npcManager.start();

try {

	entityMessageManager.sendMessage({
		senderId: guard.id,
		recipientId: elder.id,
		type: "report_sighting",
		priority: 5,
		data: {
			entityId: "player:unknown",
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

			const elderMemory = elderBrain.awareness.reportedSightings.get(
				"player:unknown"
			);

			const guardMemory = guardBrain.awareness.reportedSightings.get(
				"player:unknown"
			);

			if (!elderMemory || elderMemory.x !== 12 || elderMemory.y !== 6) {
				throw new Error("Elder did not remember the original sighting.");
			}

			if (!guardMemory || guardMemory.x !== 12 || guardMemory.y !== 6) {
				throw new Error("Guard did not remember the delegated sighting.");
			}

			console.log("TEST PASSED: Elder and Guard independently remembered the sighting.");

			if (guardBrain.goal.target.sightingId !== "player:unknown") {
				throw new Error("Guard's goal did not preserve the sighting ID.");
			}

			console.log("TEST PASSED: Guard's investigation goal preserved the sighting ID.");

			// WAIT FOR THE GUARD TO ARRIVE AND FINISH INVESTIGATING.
			setTimeout(() => {

				try {
					console.log("\n--- GUARD INVESTIGATION DIAGNOSTICS ---");
					console.log("Position:", { x: guard.x, y: guard.y });
					console.log("Brain state:", guardBrain.state);
					console.log("Active goal:", guardBrain.goal);
					console.log("Investigation:", guardBrain.investigation);
					console.log("Sighting memory:", guardBrain.awareness.reportedSightings.get("player:unknown"));
					console.log("--- END DIAGNOSTICS ---\n");

					const updatedGuardMemory = guardBrain.awareness.reportedSightings.get(
						"player:unknown"
					);

					if (
						!updatedGuardMemory ||
						!updatedGuardMemory.investigated ||
						typeof updatedGuardMemory.investigatedAt !== "number"
					) {
						throw new Error("Guard did not mark the sighting as investigated.");
					}

					console.log("TEST PASSED: Guard marked the sighting as investigated.");

					if (elderMemory.investigated) {
						throw new Error("Guard's investigation incorrectly changed the Elder's memory.");
					}

					console.log("TEST PASSED: Elder's independent memory remained unchanged.");
					console.log("\nALL SIGHTING DELEGATION TESTS PASSED.");

				} catch (error) {
					console.error(error);
					process.exitCode = 1;

				} finally {
					npcManager.stop();
				}

			}, 15000);

		} catch (error) {
			console.error(error);
			process.exitCode = 1;
			npcManager.stop();
		}

	}, 100);

} catch (error) {
	npcManager.stop();
	throw error;
}
