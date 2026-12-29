// ARIWORLD WORLD EVENT MANAGER

// UNIQUE EVENT ID COUNTER.
let nextEventId = 1;

// RECENT WORLD EVENT HISTORY.
const eventHistory = [];

// Maximum number of events retained.
const MAX_EVENT_HISTORY = 500;

// Event listeners grouped by event type.
const listeners = new Map();

// SUBSCRIBE TO AN EVENT
function subscribe(eventType, callback) {

    if (typeof eventType !== "string" || !eventType.trim()) {
        return false;
    }

    if (typeof callback !== "function") {
        return false;
    }

    if (!listeners.has(eventType)) {
        listeners.set(eventType, new Set());
    }

    listeners.get(eventType).add(callback);

    return true;
}

// UNSUBSCRIBE FROM AN EVENT
function unsubscribe(eventType, callback) {

    const eventListeners = listeners.get(eventType);

    if (!eventListeners) {
        return false;
    }

    const removed = eventListeners.delete(callback);

    if (eventListeners.size === 0) {
        listeners.delete(eventType);
    }

    return removed;
}

// PUBLISH A WORLD EVENT
function publish(event) {

    if (!event || typeof event !== "object") {
        return false;
    }

    if (typeof event.type !== "string" || !event.type.trim()) {
        return false;
    }
	// COMPLETE EVENT METADATA.
	const publishedEvent = {
		...event,
		id: `event:${nextEventId++}`,
		timestamp: Date.now(),

		source: event.source || null,
		target: event.target || null,
		data: event.data || {}
	};
	
	// STORE THE EVENT IN WORLD HISTORY.
	eventHistory.push(publishedEvent);

	// Keep history within its configured limit.
	if (eventHistory.length > MAX_EVENT_HISTORY) {
		eventHistory.shift();
	}
	
    const eventListeners = listeners.get(event.type);

    if (!eventListeners || eventListeners.size === 0) {
        return true;
    }

    // Create a stable snapshot of the listeners.
    const currentListeners = [...eventListeners];

    for (const callback of currentListeners) {

        try {

            callback(publishedEvent);

        } catch (error) {

            console.error(
                `World event listener error (${event.type}):`,
                error
            );
        }
    }

    return true;
}

// GET RECENT WORLD EVENTS.
// GET WORLD EVENT HISTORY
function getHistory(filters = {}) {

    let results = eventHistory;

    // Filter by event type.
    if (filters.type) {
        results = results.filter(
            event => event.type === filters.type
        );
    }

    // Filter by map.
    if (filters.mapId) {
        results = results.filter(
            event => event.mapId === filters.mapId
        );
    }

    // Filter events after a timestamp.
    if (typeof filters.since === "number") {
        results = results.filter(
            event => event.timestamp >= filters.since
        );
    }

    // Limit the number of returned events.
	if (Number.isInteger(filters.limit) && filters.limit >= 0) {
		results = filters.limit === 0 ? [] : results.slice(-filters.limit);
	}
    return [...results];
}

module.exports = {
    subscribe,
    unsubscribe,
    publish,
    getHistory
};

