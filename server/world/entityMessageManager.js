// ARIWORLD ENTITY MESSAGE MANAGER

// UNIQUE MESSAGE ID COUNTER.
let nextMessageId = 1;

// RECENT MESSAGE HISTORY.
const messageHistory = [];

// MAXIMUM NUMBER OF MESSAGES RETAINED.
const MAX_MESSAGE_HISTORY = 500;

// MESSAGE LISTENERS GROUPED BY RECIPIENT ID.
const listeners = new Map();

// SEND A MESSAGE FROM ONE ENTITY TO ANOTHER.
function sendMessage(message) {

    if (!message || typeof message !== "object") {
        return false;
    }

    if (typeof message.senderId !== "string" || !message.senderId.trim()) {
        return false;
    }

    if (typeof message.recipientId !== "string" || !message.recipientId.trim()) {
        return false;
    }

    if (typeof message.type !== "string" || !message.type.trim()) {
        return false;
    }

    // COMPLETE MESSAGE METADATA.
    const sentMessage = {
        ...message,

        id: `message:${nextMessageId++}`,
        timestamp: Date.now(),

        data: message.data || {}
    };

    // STORE THE MESSAGE IN HISTORY.
    messageHistory.push(sentMessage);

    // KEEP HISTORY WITHIN ITS CONFIGURED LIMIT.
    if (messageHistory.length > MAX_MESSAGE_HISTORY) {
        messageHistory.shift();
    }
	// DELIVER THE MESSAGE AFTER RECORDING IT.
	deliverMessage(sentMessage);

	return sentMessage;

}

// SUBSCRIBE AN ENTITY TO ITS INCOMING MESSAGES.
function subscribe(entityId, callback) {

    if (typeof entityId !== "string" || !entityId.trim()) {
        return false;
    }

    if (typeof callback !== "function") {
        return false;
    }

    if (!listeners.has(entityId)) {
        listeners.set(entityId, new Set());
    }

    listeners.get(entityId).add(callback);

    return true;
}

// UNSUBSCRIBE AN ENTITY FROM ITS INCOMING MESSAGES.
function unsubscribe(entityId, callback) {

    const entityListeners = listeners.get(entityId);

    if (!entityListeners) {
        return false;
    }

    const removed = entityListeners.delete(callback);

    if (entityListeners.size === 0) {
        listeners.delete(entityId);
    }

    return removed;
}

// DELIVER A MESSAGE TO ITS INTENDED RECIPIENT.
function deliverMessage(message) {

    if (!message || typeof message !== "object") {
        return false;
    }

    const entityListeners = listeners.get(message.recipientId);

    if (!entityListeners || entityListeners.size === 0) {
        return false;
    }

    // Create a stable snapshot of the listeners.
    const currentListeners = [...entityListeners];

    for (const callback of currentListeners) {

        try {

            callback(message);

        } catch (error) {

            console.error(
                `Entity message listener error (${message.type}):`,
                error
            );
        }
    }

    return true;
}


// RETRIEVE RECENT MESSAGE HISTORY.
function getHistory(filters = {}) {

    let results = [...messageHistory];

    // FILTER BY SENDER.
    if (filters.senderId) {
        results = results.filter(
            message => message.senderId === filters.senderId
        );
    }

    // FILTER BY RECIPIENT.
    if (filters.recipientId) {
        results = results.filter(
            message => message.recipientId === filters.recipientId
        );
    }

    // FILTER BY MESSAGE TYPE.
    if (filters.type) {
        results = results.filter(
            message => message.type === filters.type
        );
    }

    // FILTER BY MINIMUM TIMESTAMP.
    if (typeof filters.since === "number") {
        results = results.filter(
            message => message.timestamp >= filters.since
        );
    }

    // LIMIT THE NUMBER OF RESULTS.
    if (Number.isInteger(filters.limit) && filters.limit >= 0) {

        results = filters.limit === 0
            ? []
            : results.slice(-filters.limit);

    }

    return results;
}

module.exports = {
    sendMessage,
    subscribe,
    unsubscribe,
    deliverMessage,
    getHistory
};


