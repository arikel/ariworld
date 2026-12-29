const assert = require("node:assert/strict");

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

const npcId = "npc:1";
const mapId = "start";

const map = worldManager.getMap(mapId);
const brain = npcManager.getBrain(npcId);

// Assign the original, lower-priority goal.
assert.equal(npcManager.assignGoal(npcId, {
    type: "go_to_location",
    priority: 1,
    target: { mapId, x: 13, y: 2 }
}), true);

const originalGoal = brain.goal;

console.log("Original goal assigned.");

// Give the NPC time to begin travelling.
setTimeout(() => {

    // Interrupt it with a higher-priority goal.
    assert.equal(npcManager.assignGoal(npcId, {
        type: "go_to_location",
        priority: 2,
        target: { mapId, x: 2, y: 2 }
    }), true);

    const interruptGoal = brain.goal;

    assert.equal(brain.suspendedGoals.length, 1);

    console.log("Higher-priority goal assigned.");

    // Ensure the interrupt goal has a calculated path.
    npcManager.updateNPCGoal(npcId, mapId);

    const npc = worldManager.getEntity(npcId, mapId);

    console.log("NPC position:", npc.x, npc.y);

    // Find a non-walkable tile ID.
    const blockedTileId = Number(
        Object.keys(map.tileTypes).find(
            id => !map.tileTypes[id].walkable
        )
    );

    assert.ok(Number.isInteger(blockedTileId));

    // Block every walkable neighbouring tile.
    const blockedTiles = [];

    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {

            if (dx === 0 && dy === 0) continue;

            const x = npc.x + dx;
            const y = npc.y + dy;

            if (
                x < 0 || y < 0 ||
                x >= map.width || y >= map.height
            ) continue;

            blockedTiles.push({
                x,
                y,
                originalTileId: map.tiles[y][x]
            });

            map.tiles[y][x] = blockedTileId;
        }
    }

    console.log("Surrounding tiles blocked.");

    // Attempt movement toward the interrupt goal.
    const moved = npcManager.moveNPCAlongPath(npcId, mapId);

    assert.equal(moved, false);
    assert.equal(interruptGoal.status, "unreachable");

    console.log("PASS: Interrupt goal became unreachable.");

    // Process the unreachable goal.
    const result = npcManager.updateNPCGoal(npcId, mapId);

    assert.equal(result, "resumed");
    assert.equal(brain.goal.id, originalGoal.id);
    assert.equal(brain.suspendedGoals.length, 0);

    console.log("PASS: Original goal resumed.");
    console.log("PASS: Suspended goal stack cleared.");

    // Restore the map.
    for (const tile of blockedTiles) {
        map.tiles[tile.y][tile.x] = tile.originalTileId;
    }

    console.log("Original map restored.");

    // Verify that the original goal can calculate a fresh route.
    const resumedResult = npcManager.updateNPCGoal(npcId, mapId);

    assert.equal(resumedResult, "in_progress");
    assert.ok(originalGoal.path);

    console.log("PASS: Original goal has a fresh route.");

    npcManager.stop();

    console.log("\nALL SUSPENDED GOAL TESTS PASSED!");

    process.exit(0);

}, 800);
