
const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const worldEventManager = require("./world/worldEventManager");

// INITIALIZE THE WORLD
worldManager.initialize();

// START NPC SIMULATION
npcManager.start();
const elder = worldManager.getEntity("npc:1", "start");

if (!elder) {
    console.error("Village Elder not found!");
    process.exit(1);
}

// PUBLISH A WORLD EVENT
console.log("\nPublishing village attack...\n");

worldEventManager.publish({
    type: "village_under_attack",
    mapId: "start",
    x: 8,
    y: 3,

    perception: {
        sight: 8,
        hearing: 15
    },

    source: {
        entityId: "monster:1"
    },

    target: {
        entityId: "village:greenhaven"
    },

    data: {
        severity: "high",
        message: "A monster is attacking Greenhaven!"
    }
});

/*
// SIMULATE THE VILLAGE BECOMING SAFE.
setTimeout(() => {

    console.log("\nThe village is safe! Cancelling emergency goal...\n");

    const brain = npcManager.getBrain("npc:1");
    const goalId = brain?.goal?.id;

    const cancelled = npcManager.cancelGoal(
        "npc:1",
        "start",
        goalId
    );

    console.log("Goal cancellation result:", cancelled);

}, 3500);
*/

// SIMULATE THE VILLAGE BECOMING SAFE.
setTimeout(() => {

    console.log("\nThe village is safe! Publishing event...\n");

    worldEventManager.publish({
        type: "village_safe",
        mapId: "start",

        // Resolve the original attack.
        sourceEventId: "event:1",

        data: {
            message: "The monster has been defeated. Greenhaven is safe!"
        }
    });

}, 3500);

// OBSERVE THE ELDER'S RESPONSE.
setTimeout(() => {

    const updatedElder = worldManager.getEntity("npc:1", "start");
    const brain = npcManager.getBrain("npc:1");

    console.log("\nFINAL ELDER STATUS:");

    console.log(
        "Position:",
        updatedElder.x,
        updatedElder.y
    );

    console.log("State:", brain.state);
    console.log("Goal:", brain.goal?.type || "none");

    npcManager.stop();

}, 12000);


console.log("\nTest finished.");
