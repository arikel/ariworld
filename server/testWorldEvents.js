const worldEventManager = require("./world/worldEventManager");

function elderListener(event) {
    console.log("Elder received:");
    console.log("ID:", event.id);
    console.log("Type:", event.type);
    console.log("Timestamp:", event.timestamp);
    console.log("Message:", event.data.message);
}

function guardListener(event) {
    console.log("Guard received:", event.type, event.data.message);
}

// Subscribe both listeners.
worldEventManager.subscribe("village_under_attack", elderListener);
worldEventManager.subscribe("village_under_attack", guardListener);

// Publish an event.
console.log("\nPublishing world event...\n");

worldEventManager.publish({
    type: "village_under_attack",
    data: {
        message: "A monster is attacking Greenhaven!"
    }
});

// Unsubscribe the guard.
worldEventManager.unsubscribe("village_under_attack", guardListener);

// Publish again.
console.log("\nPublishing again...\n");

worldEventManager.publish({
    type: "village_under_attack",
    data: {
        message: "The attack is continuing!"
    }
});

console.log("\nWORLD EVENT HISTORY:");

const history = worldEventManager.getHistory();

for (const event of history) {

    console.log(
        event.id,
        "|",
        event.type,
        "|",
        event.data.message
    );
}

console.log("\nFILTERED HISTORY:");
console.log("\nMAP FILTERED HISTORY:");

const mapEvents = worldEventManager.getHistory({
    mapId: "start"
});

for (const event of mapEvents) {
    console.log(event.id, "|", event.type, "|", event.mapId);
}

const attackHistory = worldEventManager.getHistory({
    type: "village_under_attack",
    limit: 1
});

console.log("Last attack:", attackHistory[0].id);

console.log("\nEMPTY HISTORY:");

console.log(
    worldEventManager.getHistory({
        type: "unknown_event"
    })
);


function contextListener(event) {

    console.log("\nCONTEXTUAL EVENT:");
    console.log("ID:", event.id);
    console.log("Map:", event.mapId);
    console.log("Source:", event.source.entityId);
    console.log("Target:", event.target.entityId);
    console.log("Severity:", event.data.severity);
}

worldEventManager.subscribe(
    "village_under_attack",
    contextListener
);


worldEventManager.publish({
    type: "village_under_attack",
    mapId: "start",

    source: {
        entityId: "monster:1"
    },

    target: {
        entityId: "village:greenhaven"
    },

    data: {
        severity: "high"
    }
});

