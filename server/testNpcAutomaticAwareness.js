const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityFactory = require("./entities/entityFactory");

// INITIALIZE THE WORLD.
worldManager.initialize();

// ADD A TEST PLAYER NEAR THE ELDER.
const player = entityFactory.createEntity({
	id: "player:auto",
	type: "player",
	name: "Automatic Test Player",
	mapId: "start",
	x: 6,
	y: 4
});

worldManager.addEntity(player);

// START NPC AI.
npcManager.start(() => {});

// CHECK THE ELDER'S INITIAL MEMORY.
const elderBrain = npcManager.getBrain("npc:1");

console.log("\nInitial Elder memory:");
console.log([...elderBrain.awareness.knownEntities.values()]);

// WAIT FOR AN NPC SCHEDULER CYCLE.
setTimeout(() => {

	const rememberedPlayer =
		elderBrain.awareness.knownEntities.get("player:auto");

	console.log("\nElder's updated memory:");
	console.log(rememberedPlayer);

	if (rememberedPlayer) {
		console.log("\nPASS: Elder automatically detected the player.");
	} else {
		console.log("\nFAIL: Elder did not detect the player.");
	}

	npcManager.stop();

}, 500);
