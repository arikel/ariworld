const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityFactory = require("./entities/entityFactory");

// INITIALIZE THE WORLD.
worldManager.initialize();

// ADD A TEST PLAYER NEAR THE ELDER.
const player = entityFactory.createEntity({
	id: "player:moving",
	type: "player",
	name: "Moving Test Player",
	mapId: "start",
	x: 6,
	y: 4
});

worldManager.addEntity(player);

// START NPC AI.
npcManager.start(() => {});

const elderBrain = npcManager.getBrain("npc:1");

// WAIT FOR THE ELDER TO DETECT THE PLAYER.
setTimeout(() => {

	const firstMemory =
		elderBrain.awareness.knownEntities.get("player:moving");

	console.log("\nElder's first observation:");
	console.log(firstMemory);

	if (!firstMemory) {
		console.log("FAIL: Elder did not detect the player.");
		npcManager.stop();
		return;
	}

	// MOVE THE PLAYER TO A NEW POSITION.
	worldManager.updateEntityPosition(
		"player:moving",
		"start",
		8,
		4
	);

	console.log("\nPlayer moved to (8, 4).");

	// WAIT FOR THE NEXT AWARENESS UPDATE.
	setTimeout(() => {

		const updatedMemory =
			elderBrain.awareness.knownEntities.get("player:moving");

		console.log("\nElder's updated observation:");
		console.log(updatedMemory);

		if (
			updatedMemory &&
			updatedMemory.x === 8 &&
			updatedMemory.y === 4
		) {
			console.log("\nPASS: Elder noticed the player's movement.");
		} else {
			console.log("\nFAIL: Elder's memory was not updated.");
		}

		npcManager.stop();

	}, 350);

}, 350);
