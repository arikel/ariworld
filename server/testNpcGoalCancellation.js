const assert = require("node:assert/strict");
const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

const npcId = "npc:1";
const mapId = "start";
const brain = npcManager.getBrain(npcId);

try {

    // Assign the original goal.
    assert.equal(npcManager.assignGoal(npcId, {
        type: "go_to_location",
        priority: 1,
        target: { mapId, x: 13, y: 2 }
    }), true);

    const goal1 = brain.goal.id;

    // Interrupt with priority 2.
    assert.equal(npcManager.assignGoal(npcId, {
        type: "go_to_location",
        priority: 2,
        target: { mapId, x: 2, y: 2 }
    }), true);

    const goal2 = brain.goal.id;

    // Interrupt again with priority 3.
    assert.equal(npcManager.assignGoal(npcId, {
        type: "go_to_location",
        priority: 3,
        target: { mapId, x: 10, y: 9 }
    }), true);

    const goal3 = brain.goal.id;

    console.log("\nThree goals assigned.");

    // Cancel the active priority-3 goal.
    assert.equal(
        npcManager.cancelGoal(npcId, mapId, goal3),
        true
    );

    assert.equal(brain.goal.id, goal2);
    console.log("PASS: Priority 2 resumed.");

    // Cancel the suspended priority-1 goal.
    assert.equal(
        npcManager.cancelGoal(npcId, mapId, goal1),
        true
    );

    assert.equal(brain.goal.id, goal2);
    assert.equal(brain.suspendedGoals.length, 0);

    console.log("PASS: Suspended goal cancelled.");

    // Cancel the final active goal.
    assert.equal(
        npcManager.cancelGoal(npcId, mapId, goal2),
        true
    );

    assert.equal(brain.goal, null);
    assert.equal(brain.suspendedGoals.length, 0);

    console.log("PASS: Final goal cancelled.");

    // Try cancelling an already cancelled goal.
    assert.equal(
        npcManager.cancelGoal(npcId, mapId, goal2),
        false
    );

    console.log("PASS: Invalid cancellation rejected.");

    console.log("\nFinal NPC state:", brain.state);
    console.log("Active goal:", brain.goal);
    console.log("Suspended goals:", brain.suspendedGoals.length);

    console.log("\nALL CANCELLATION TESTS PASSED!");

} finally {

    npcManager.stop();
}
