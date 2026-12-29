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

// Assign a distant destination.
const assigned = npcManager.assignGoal(npcId, {
    type: "go_to_location",
    priority: 1,
    target: { mapId, x: 13, y: 2 }
});

assert.equal(assigned, true);

// Calculate the initial route.
const goal = brain.goal;

const result = npcManager.updateNPCGoal(npcId, mapId);

assert.equal(result, "in_progress");
assert.ok(goal.path.length > 0);

console.log("Initial route calculated.");
console.log("Initial path:", goal.path);

// Let the NPC start moving.
setTimeout(() => {

    const nextPosition = goal.path[goal.pathIndex];

    console.log("\nNext position:", nextPosition);

    // Find a non-walkable tile ID.
    const blockedTileId = Object.keys(map.tileTypes).find(
        id => !map.tileTypes[id].walkable
    );

    assert.notEqual(blockedTileId, undefined);

    // Temporarily block the NPC's next position.
    const originalTileId =
        map.tiles[nextPosition.y][nextPosition.x];

    map.tiles[nextPosition.y][nextPosition.x] =
        Number(blockedTileId);

    console.log("Blocked the next tile.");
    // Save the old route.
    const oldPath = goal.path;

    // Attempt movement.
    const moved = npcManager.moveNPCAlongPath(
        npcId,
        mapId
    );

    assert.equal(moved, false);

    // Check that a new route was calculated.
    assert.notEqual(goal.path, null);
    assert.notEqual(goal.path, oldPath);

    // The new route must avoid the blocked tile.
    const avoidsBlockedTile = !goal.path.some(
        position =>
            position.x === nextPosition.x &&
            position.y === nextPosition.y
    );

    assert.equal(avoidsBlockedTile, true);

    console.log("PASS: Alternative route calculated.");
    console.log("New path:", goal.path);

    // Restore the original tile.
    map.tiles[nextPosition.y][nextPosition.x] =
        originalTileId;

    console.log("Original tile restored.");

    npcManager.stop();

    console.log("\nALL TESTS PASSED!");

    process.exit(0);
    
}, 500);
