const assert = require("node:assert/strict");
const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

const npcId = "npc:1";
const mapId = "start";
const brain = npcManager.getBrain(npcId);

const assigned = npcManager.assignGoal(npcId, {
    type: "go_to_location",
    priority: 1,
    target: { mapId, x: 13, y: 2 }
});

assert.equal(assigned, true);

const originalGoal = brain.goal;
console.log("Original goal assigned.");

setTimeout(() => {

    const interrupted = npcManager.assignGoal(npcId, {
        type: "go_to_location",
        priority: 2,
        target: { mapId, x: 2, y: 2 }
    });

    assert.equal(interrupted, true);

    const interruptGoal = brain.goal;
    console.log("Higher-priority goal assigned.");

    setTimeout(() => {

        const npc = worldManager.getEntity(npcId, mapId);

        console.log("Position before cancellation:", npc.x, npc.y);

        const cancelled = npcManager.cancelGoal(
            npcId, mapId, interruptGoal.id
        );

        assert.equal(cancelled, true);
        assert.equal(brain.goal.id, originalGoal.id);
        assert.equal(brain.goal.path, undefined);
        assert.equal(brain.goal.pathIndex, undefined);

        console.log("PASS: Original goal resumed.");
        console.log("PASS: Old path cleared.");

    }, 400);

}, 800);

setTimeout(() => {

    npcManager.stop();

    const npc = worldManager.getEntity(npcId, mapId);

    console.log("Final position:", npc.x, npc.y);
    console.log("Original goal status:", originalGoal.status);

    assert.equal(originalGoal.status, "completed");

    console.log("PASS: Original journey completed.");

    process.exit(0);

}, 15000);
