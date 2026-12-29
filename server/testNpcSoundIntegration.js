
// TEST COMPLETE NPC SOUND INTEGRATION

const worldManager = require("./worldManager");
const soundManager = require("./entities/soundManager");
const npcManager = require("./entities/npcManager");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE THREE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

// INITIALIZE THEIR BRAINS WITHOUT STARTING MOVEMENT TIMERS.
npcManager.initializeNPCBrain(elder);
npcManager.initializeNPCBrain(guard);
npcManager.initializeNPCBrain(villager);

// EMIT A FOOTSTEPS SOUND.
console.log("\nEmitting footsteps sound...");

const listeners = soundManager.emitSound({
	type: "footsteps",
	mapId: "start",
	x: 6,
	y: 4,
	intensity: 6,
	sourceId: "player:test"
});

// GET THEIR BRAINS.
const elderBrain = npcManager.getBrain(elder.id);
const guardBrain = npcManager.getBrain(guard.id);
const villagerBrain = npcManager.getBrain(villager.id);

// DISPLAY THE RESULTS.
console.log("\nNPCs that heard the sound:", listeners);

console.log("\nVillage Elder:");
console.log("Remembered sound:", elderBrain.awareness.heardSounds.size);
console.log("Goal:", elderBrain.goal);

console.log("\nVillage Guard:");
console.log("Remembered sound:", guardBrain.awareness.heardSounds.size);
console.log("Goal:", guardBrain.goal);

console.log("\nVillage Villager:");
console.log("Remembered sound:", villagerBrain.awareness.heardSounds.size);
console.log("Goal:", villagerBrain.goal);

// VALIDATE THE RESULTS.
if (
	listeners !== 2 ||
	elderBrain.awareness.heardSounds.size !== 1 ||
	guardBrain.awareness.heardSounds.size !== 1 ||
	villagerBrain.awareness.heardSounds.size !== 0 ||
	elderBrain.goal?.type !== "go_to_location" ||
	guardBrain.goal?.type !== "go_to_location" ||
	villagerBrain.goal !== null
) {
	throw new Error("NPC sound integration test failed.");
}

console.log("\nTEST PASSED: Automatic NPC sound integration works.");
