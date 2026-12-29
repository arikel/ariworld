const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityFactory = require("./entities/entityFactory");
const npcAwareness = require("./entities/npcAwareness");

// INITIALIZE THE WORLD.
worldManager.initialize();

// ADD A TEST PLAYER NEAR THE ELDER.
const player = entityFactory.createEntity({
	id: "player:visibility",
	type: "player",
	name: "Visibility Test Player",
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
		elderBrain.awareness.knownEntities.get("player:visibility");

	console.log("\nElder sees player:");
	console.log(firstMemory);

	if (!firstMemory || firstMemory.visible !== true) {
		console.log("FAIL: Player was not detected.");
		npcManager.stop();
		return;
	}

	// MOVE THE PLAYER OUTSIDE THE ELDER'S SIGHT.
	worldManager.updateEntityPosition(
		"player:visibility",
		"start",
		15,
		10
	);

	console.log("\nPlayer moved outside sight.");

	// FORCE AN AWARENESS UPDATE FOR A DETERMINISTIC TEST.
	npcAwareness.updateAwareness("npc:1", "start");

	const updatedMemory =
		elderBrain.awareness.knownEntities.get("player:visibility");

	console.log("\nElder's memory after player leaves:");
	console.log(updatedMemory);

	if (
		updatedMemory &&
		updatedMemory.visible === false &&
		updatedMemory.x === 6 &&
		updatedMemory.y === 4
	) {
		console.log("\nPASS: Elder remembers the player but can no longer see them.");
	} else {
		console.log("\nFAIL: Visibility or last known position is incorrect.");
	}

	npcManager.stop();

}, 350);
