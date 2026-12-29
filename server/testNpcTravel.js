
const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

// Initialize the world.
worldManager.initialize();

// Start the NPC manager.
npcManager.start();

// Assign the Village Elder a travel goal.
const assigned = npcManager.assignGoal("npc:1", {
    type: "go_to_location",
    target: {
        mapId: "start",
        x: 7,
        y: 6
    }
});

console.log("Goal assigned:", assigned);

// Check the result after travelling.
setTimeout(() => {

    const elder = worldManager.getEntity("npc:1", "start");
    const brain = npcManager.getBrain("npc:1");

    console.log("\nVillage Elder final position:");
    console.log("Position:", elder.x, elder.y);
    console.log("State:", brain.state);
    console.log("Goal:", brain.goal);
	console.log("Path progress:", brain.goal?.pathIndex, "/", brain.goal?.path?.length);
    npcManager.stop();

    process.exit(0);

}, 3000);
