const assert = require("node:assert/strict");

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");

worldManager.initialize();
npcManager.start();

const npcId = "npc:1";
const mapId = "start";

const npc = worldManager.getEntity(npcId, mapId);
const map = worldManager.getMap(mapId);
const brain = npcManager.getBrain(npcId);

// Assign a travel goal.
const assigned = npcManager.assignGoal(npcId, {
    type: "go_to_location",
    priority: 1,
    target: { mapId, x: 13, y: 2 }
});

assert.equal(assigned, true);

const goal = brain.goal;

// Calculate the initial route.
const result = npcManager.updateNPCGoal(npcId, mapId);

assert.equal(result, "in_progress");
assert.ok(goal.path);

console.log("Initial route calculated.");

// Wait until the NPC has started travelling.
setTimeout(() => {

    const currentNPC = worldManager.getEntity(npcId, mapId);

    console.log("NPC position:", currentNPC.x, currentNPC.y);

    // Find a non-walkable tile ID.
    const blockedTileId = Number(
        Object.keys(map.tileTypes).find(
            id => !map.tileTypes[id].walkable
        )
    );

    assert.ok(Number.isInteger(blockedTileId));

    // Save the original tiles around the NPC.
    const blockedTiles = [];

    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {

            if (dx === 0 && dy === 0) continue;

            const x = currentNPC.x + dx;
            const y = currentNPC.y + dy;

            if (
                x < 0 || y < 0 ||
                x >= map.width || y >= map.height
            ) {
                continue;
            }

            blockedTiles.push({
                x,
                y,
                originalTileId: map.tiles[y][x]
            });

            map.tiles[y][x] = blockedTileId;
        }
    }

    console.log("Surrounding tiles blocked.");

    // Attempt the next movement step.
    const moved = npcManager.moveNPCAlongPath(npcId, mapId);

    assert.equal(moved, false);
    assert.equal(goal.status, "unreachable");

    console.log("PASS: Goal marked unreachable.");

    // Let the goal manager process the failure.
    const handled = npcManager.updateNPCGoal(npcId, mapId);

    assert.equal(brain.goal, null);

    console.log("Goal handling result:", handled);
    console.log("PASS: Unreachable goal cancelled.");

    // Restore every modified tile.
    for (const tile of blockedTiles) {
        map.tiles[tile.y][tile.x] = tile.originalTileId;
    }

    console.log("Original map restored.");

    npcManager.stop();

    console.log("\nALL UNREACHABLE ROUTE TESTS PASSED!");

    process.exit(0);

}, 500);
