const worldManager = require("./worldManager");
const entityFactory = require("./entities/entityFactory");
const npcManager = require("./entities/npcManager");

// Initialize the world.
worldManager.initialize();

// Create test NPC.
const npc = entityFactory.createEntity({
    id: "npc:cancel_test",
    type: "npc",
    name: "Cancellation Test",
    mapId: "start",
    x: 5,
    y: 4
});

npc.data.role = "elder";

worldManager.addEntity(npc);
npcManager.start();

const brain = npcManager.getBrain("npc:cancel_test");

// Assign original goal.
npcManager.assignGoal("npc:cancel_test", {
    type: "go_to_location",
    priority: 1,
    target: { mapId: "start", x: 10, y: 4 }
});

console.log("Original goal:", brain.goal.id);

// Test stages.
let stage = 0;
let emergencyId = null;

const checkTimer = setInterval(() => {

    const currentNPC = worldManager.getEntity(
        "npc:cancel_test",
        "start"
    );

    if (!currentNPC) return;

    // Wait until the original goal has made progress.
    if (stage === 0 && currentNPC.x > 5) {

        stage = 1;

        // Assign emergency goal.
        npcManager.assignGoal("npc:cancel_test", {
            type: "go_to_location",
            priority: 10,
            target: { mapId: "start", x: 6, y: 7 }
        });

        emergencyId = brain.goal.id;

        console.log("\nEmergency assigned:", emergencyId);
        console.log("Suspended:", brain.suspendedGoals.length);
    }

    // Cancel emergency after it has started moving.
    if (stage === 1 && currentNPC.y > 4) {

        stage = 2;

        console.log("\nCancelling emergency:", emergencyId);

        const cancelled = npcManager.cancelGoal(
            "npc:cancel_test",
            "start",
            emergencyId
        );

        console.log("Cancellation accepted:", cancelled);
        console.log("Active goal:", brain.goal && brain.goal.id);
        console.log("Active priority:", brain.goal && brain.goal.priority);
        console.log("Suspended:", brain.suspendedGoals.length);
        console.log("NPC state:", brain.state);
    }

    // Wait for the original goal to finish.
    if (stage === 2 && !brain.goal &&
        brain.suspendedGoals.length === 0) {

        clearInterval(checkTimer);
        clearTimeout(safetyTimer);
        npcManager.stop();

        console.log("\nTEST FINISHED");
        console.log("Final position:", currentNPC.x, currentNPC.y);
        console.log("Final state:", brain.state);
    }

}, 250);

// Safety timeout.
const safetyTimer = setTimeout(() => {

    clearInterval(checkTimer);
    npcManager.stop();

    console.log("\nTEST TIMED OUT");
    console.log("Active goal:", brain.goal);
    console.log("Suspended:", brain.suspendedGoals.length);

}, 45000);
