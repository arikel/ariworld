const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

// Assign the original, lower-priority goal.
console.log("\nAssigning original goal...");

const firstGoal = npcManager.assignGoal("npc:1", {
    type: "go_to_location",
    priority: 1,
    target: {
        mapId: "start",
        x: 12,
        y: 8
    }
});

console.log("Original goal assigned:", firstGoal);

// Interrupt it after the Elder has had time to move.
setTimeout(() => {

    console.log("\nAssigning higher-priority goal...");

    const secondGoal = npcManager.assignGoal("npc:1", {
        type: "go_to_location",
        priority: 2,
        target: {
            mapId: "start",
            x: 7,
            y: 6
        }
    });

    const brain = npcManager.getBrain("npc:1");

    console.log("Interrupting goal assigned:", secondGoal);
    console.log("Current goal priority:", brain.goal?.priority);
    console.log("Suspended goals:", brain.suspendedGoals.length);

}, 600);

// Inspect the Elder after enough time for both journeys.
setTimeout(() => {

    const elder = worldManager.getEntity("npc:1", "start");
    const brain = npcManager.getBrain("npc:1");

    console.log("\nFINAL RESULT");
    console.log("Position:", elder.x, elder.y);
    console.log("State:", brain.state);
    console.log("Active goal:", brain.goal);
    console.log("Suspended goals:", brain.suspendedGoals.length);

    npcManager.stop();
    process.exit(0);

}, 10000);
