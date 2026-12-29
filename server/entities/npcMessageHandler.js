// ARIWORLD NPC MESSAGE HANDLER

// INTERPRET AN INCOMING MESSAGE FOR ONE NPC.
function handleMessage(npc, message) {

    if (!npc || npc.type !== "npc") {
        return null;
    }

    if (!message || typeof message.type !== "string") {
        return null;
    }

    const role = npc.data?.role;

    let interpretation = null;

    // HANDLE REQUEST FOR HELP.
    if (message.type === "request_help") {

        switch (role) {

            case "elder":

                interpretation = {
                    reaction: "consider_request",
                    message: "The village needs help."
                };

                break;

            case "guard":

                interpretation = {
                    reaction: "protect_village",
                    message: "I must assess the threat to the village."
                };

                break;

            case "villager":

                interpretation = {
                    reaction: "seek_safety",
                    message: "I should find somewhere safe."
                };

                break;

            default:

                interpretation = {
                    reaction: "unknown",
                    message: "I don't know how to respond to this request."
                };

        }
    }

    if (!interpretation) {
        return null;
    }

    return {
        npcId: npc.id,
        npcName: npc.name,
        messageId: message.id ?? null,
        messageType: message.type,
        senderId: message.senderId ?? null,
        ...interpretation
    };
}

module.exports = {
    handleMessage
};
