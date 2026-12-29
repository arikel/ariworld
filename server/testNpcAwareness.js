
const worldManager = require("./worldManager");
const npcAwareness = require("./entities/npcAwareness");
const entityFactory = require("./entities/entityFactory");
const npcManager = require("./entities/npcManager");

// INITIALIZE THE WORLD
worldManager.initialize();

// ADD A TEST PLAYER TO GREENHAVEN
const testPlayer = entityFactory.createEntity({
	id: "player:test",
	type: "player",
	name: "Test Player",
	mapId: "start",
	x: 6,
	y: 4
});

worldManager.addEntity(testPlayer);
// INITIALIZE NPC BRAINS AND AWARENESS.
npcManager.start(() => {});

// UPDATE THE ELDER'S AWARENESS.
const elderUpdated = npcAwareness.updateAwareness("npc:1", "start");

// UPDATE THE GUARD'S AWARENESS.
const guardUpdated = npcAwareness.updateAwareness("npc:2", "start");

// INSPECT THEIR PRIVATE MEMORIES.
const elderBrain = npcManager.getBrain("npc:1");
const guardBrain = npcManager.getBrain("npc:2");

console.log("\nVillage Elder remembers:");

console.log([...elderBrain.awareness.knownEntities.values()]);

console.log("\nVillage Guard remembers:");

console.log([...guardBrain.awareness.knownEntities.values()]);

// REMOVE THE TEST PLAYER FROM THE WORLD.
worldManager.removeEntity("player:test", "start");

// UPDATE THE ELDER'S AWARENESS AGAIN.
npcAwareness.updateAwareness("npc:1", "start");

// CHECK WHETHER THE ELDER STILL REMEMBERS THE PLAYER.
const rememberedPlayer =
	elderBrain.awareness.knownEntities.get("player:test");

console.log("\nElder remembers player after disappearance:");
console.log(rememberedPlayer);

// VERIFY THE LAST KNOWN POSITION.
if (
	rememberedPlayer &&
	rememberedPlayer.x === 6 &&
	rememberedPlayer.y === 4
) {
	console.log("PASS: Last known position preserved.");
} else {
	console.log("FAIL: Player memory was lost.");
}

// STOP NPC TIMERS.
npcManager.stop();

// TEST EACH NPC'S PERCEPTION
for (const npcId of ["npc:1", "npc:2", "npc:3"]) {

	const npc = worldManager.getEntity(npcId, "start");

	const visibleEntities = npcAwareness.detectNearbyEntities(
		npcId,
		"start"
	);

	console.log(`\n${npc.name} can see:`);

	if (visibleEntities.length === 0) {
		console.log("Nobody.");
	} else {
		for (const entity of visibleEntities) {
			console.log(
				`${entity.name} (${entity.x}, ${entity.y})`
			);
		}
	}
}
