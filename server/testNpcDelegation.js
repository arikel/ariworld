
const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityMessageManager = require("./world/entityMessageManager");

// INITIALIZE THE WORLD.
worldManager.initialize();

// GET THE NPCS.
const elder = worldManager.getEntity("npc:1", "start");
const guard = worldManager.getEntity("npc:2", "start");
const villager = worldManager.getEntity("npc:3", "start");

if (!elder || !guard || !villager) {
    throw new Error("Could not find all three village NPCs.");
}

// START NPC MESSAGE LISTENERS.
npcManager.start();

try {

    console.log("\nSending a help request to the Elder...\n");

    // SEND A HELP REQUEST TO THE ELDER.
    const incomingMessage = entityMessageManager.sendMessage({
        senderId: villager.id,
        recipientId: elder.id,
        type: "request_help",
        priority: 5,
        data: {
            message: "The village is under attack!",
            urgency: "high"
        }
    });

    console.log("Incoming message:", incomingMessage.id);

    // CONFIRM THE ELDER HAS NO ACTIVE GOAL.
    const elderBrain = npcManager.getBrain(elder.id);

    if (elderBrain.goal) {
        throw new Error("Elder unexpectedly has an active goal.");
    }

    console.log("\nElder is idle with no active goal.");

    // TRIGGER THE NORMAL SCHEDULING LOOP IMMEDIATELY.
    console.log("\nTriggering Elder's scheduled update...\n");

    npcManager.scheduleNPC(
        elder.id,
        "start",
        null,
        0
    );

    // ALLOW THE SCHEDULED UPDATE TO RUN.
    setTimeout(() => {

        const guardBrain = npcManager.getBrain(guard.id);

        console.log("\nGuard's current goal:");
        console.log(guardBrain?.goal || "No goal assigned");

        if (
            !guardBrain?.goal ||
            guardBrain.goal.target?.x !== 7 ||
            guardBrain.goal.target?.y !== 6
        ) {
            console.error("\nTEST FAILED: Guard did not receive the delegated goal.");
            process.exitCode = 1;
        } else {
            console.log("\nTEST PASSED: Idle Elder successfully delegated the request.");
        }

        npcManager.stop();

    }, 100);

} catch (error) {

    npcManager.stop();
    throw error;

}
