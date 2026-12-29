
// TEST NPC SOUND GOAL ASSIGNMENT

const worldManager = require("./worldManager");
const soundManager = require("./entities/soundManager");
const npcManager = require("./entities/npcManager");

// INITIALIZE THE WORLD.
worldManager.initialize();

// CREATE A FOOTSTEPS SOUND.
const sound = soundManager.createSound({
	type: "footsteps",
	mapId: "start",
	x: 6,
	y: 4,
	intensity: 6,
	sourceId: "player:test"
});

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");
// INITIALIZE THEIR BRAINS WITHOUT STARTING MOVEMENT TIMERS.
npcManager.initializeNPCBrain(elder);
npcManager.initializeNPCBrain(guard);
npcManager.initializeNPCBrain(villager);
// HANDLE THE SOUND FOR EACH NPC.
npcManager.handleNPCSound(elder, sound);
npcManager.handleNPCSound(guard, sound);
npcManager.handleNPCSound(villager, sound);

// GET THEIR BRAINS.
const elderBrain = npcManager.getBrain(elder.id);
const guardBrain = npcManager.getBrain(guard.id);
const villagerBrain = npcManager.getBrain(villager.id);

// DISPLAY THE RESULTS.
console.log("\nVillage Elder goal:");
console.log(elderBrain?.goal);

console.log("\nVillage Guard goal:");
console.log(guardBrain?.goal);

console.log("\nVillage Villager goal:");
console.log(villagerBrain?.goal);

// VALIDATE THE RESULTS.
if (
	elderBrain?.goal?.type !== "go_to_location" ||
	guardBrain?.goal?.type !== "go_to_location" ||
	villagerBrain?.goal
) {
	throw new Error("NPC sound goal test failed.");
}

console.log("\nTEST PASSED: NPC sound goals assigned correctly.");
