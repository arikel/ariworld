// ARIWORLD NPC MESSAGING INTEGRATION TEST

const worldManager = require("./worldManager");
const npcManager = require("./entities/npcManager");
const entityMessageManager = require("./world/entityMessageManager");
const npcDecisionMaker = require("./entities/npcDecisionMaker");

// INITIALIZE THE WORLD.
worldManager.initialize();

// START THE NPC MANAGER.
npcManager.start();

    // FIND THE VILLAGE villager.
    const villager = worldManager.getEntity("npc:3", "start");

    if (!villager) {

        console.error("Village villager not found.");

    } else {

        console.log("\nSending a message to the Village villager...\n");

        const villagerMessage = entityMessageManager.sendMessage({

            senderId: "npc:1",
            recipientId: villager.id,
            type: "request_help",

            data: {
                message: "The village needs protection!",
                urgency: "high"
            }

        });

        console.log("\nMessage sent:", villagerMessage.id);

        console.log("\nvillager's active goal:");
        console.log(npcManager.getBrain(villager.id)?.goal);

    }
    
	npcManager.stop();

