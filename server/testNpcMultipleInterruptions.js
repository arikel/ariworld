const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

function assignAndReport(priority, x, y, description) {

    console.log(`\n${description}`);

    const assigned = npcManager.assignGoal("npc:1", {
        type: "go_to_location",
        priority,
        target: {
            mapId: "start",
            x,
            y
        }
    });

    const brain = npcManager.getBrain("npc:1");

    console.log("Assigned:", assigned);
    console.log("Active priority:", brain.goal?.priority);
    console.log("Active target:", brain.goal?.target);
    console.log("Suspended goals:", brain.suspendedGoals.map(goal => ({
        priority: goal.priority,
        target: goal.target
    })));
}

// Priority 1: Original journey.
assignAndReport(1, 13, 2, "ORIGINAL GOAL");

// Priority 2: First interruption.
setTimeout(() => {
    assignAndReport(2, 2, 2, "FIRST INTERRUPTION");
}, 800);

// Priority 3: Second interruption.
setTimeout(() => {
    assignAndReport(3, 10, 9, "SECOND INTERRUPTION");
}, 1600);

// Inspect the final result.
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

}, 16000);
