const {
    verifySocketToken
} = require('../middleware/socketAuth');

const {
    joinRoomSchema,
    locationUpdateSchema
} = require('../validators/locationValidator');

const {
    LocationError,
    requireActiveMembership,
    saveLocation,
    getRideLocations
} = require('../services/locationService');

const getRoomName = (rideId) => {
    return `ride:${String(rideId).toLowerCase()}`;
};

const registerRideEvents = (io, socket) => {
    let lastUpdateAt = 0;

    let locationUpdateRunning = false;

    const authenticate = async () => {
        const identity = await verifySocketToken(
            socket.handshake.auth.token
        );

        return identity;
    };

    const handleError = (
        error,
        acknowledge
    ) => {
        if (error instanceof LocationError) {
            acknowledge({
                success: false,
                message: error.message,
                statusCode: error.statusCode
            });

            return;
        }

        console.error(
            'Ride socket operation failed:',
            error.message
        );

        acknowledge({
            success: false,
            message: 'Unable to complete operation'
        });
    };

    socket.on(
        'ride:join',

        async (payload, acknowledge) => {
            if (
                typeof acknowledge !== 'function'
            ) {
                return;
            }

            const validation =
                joinRoomSchema.safeParse(payload);

            if (!validation.success) {
                acknowledge({
                    success: false,
                    message: 'Invalid ride ID'
                });

                return;
            }

            const { rideId } = validation.data;

            try {
                const identity =
                    await authenticate();

                await requireActiveMembership(
                    rideId,
                    identity.userId
                );

                for (const room of socket.rooms) {
                    if (room.startsWith('ride:')) {
                        await socket.leave(room);
                    }
                }

                await socket.join(
                    getRoomName(rideId)
                );

                const locations =
                    await getRideLocations(
                        rideId,
                        identity.userId
                    );

                acknowledge({
                    success: true,

                    message: 'Joined private ride room',

                    rideId,

                    locations
                });

                console.log(
                    'Rider joined private ride room:',
                    rideId
                );

            } catch (error) {
                await socket.leave(
                    getRoomName(rideId)
                );

                handleError(
                    error,
                    acknowledge
                );
            }
        }
    );

    socket.on(
        'ride:leave',

        async (payload, acknowledge) => {
            if (
                typeof acknowledge !== 'function'
            ) {
                return;
            }

            const validation =
                joinRoomSchema.safeParse(payload);

            if (!validation.success) {
                acknowledge({
                    success: false,
                    message: 'Invalid ride ID'
                });

                return;
            }

            await socket.leave(
                getRoomName(
                    validation.data.rideId
                )
            );

            acknowledge({
                success: true,
                message: 'Left ride room'
            });
        }
    );

    socket.on(
        'location:update',

        async (payload, acknowledge) => {
            if (
                typeof acknowledge !== 'function'
            ) {
                return;
            }

            const validation =
                locationUpdateSchema.safeParse(
                    payload
                );

            if (!validation.success) {
                acknowledge({
                    success: false,
                    message: 'Invalid location data'
                });

                return;
            }

            const data = validation.data;

            const roomName =
                getRoomName(data.rideId);

            if (!socket.rooms.has(roomName)) {
                acknowledge({
                    success: false,
                    message: 'Join the ride room first'
                });

                return;
            }

            const now = Date.now();

            if (
                locationUpdateRunning ||
                now - lastUpdateAt < 3000
            ) {
                acknowledge({
                    success: false,
                    message: 'Location update rate exceeded'
                });

                return;
            }

            locationUpdateRunning = true;

            lastUpdateAt = now;

            try {
                const identity =
                    await authenticate();

                const result =
                    await saveLocation(
                        identity.userId,
                        data
                    );

                const location = {
                    rideId: data.rideId,

                    userId: identity.userId,

                    name: identity.name,

                    latitude:
                        result.location.latitude,

                    longitude:
                        result.location.longitude,

                    accuracy:
                        result.location.accuracy,

                    speed:
                        result.location.speed,

                    heading:
                        result.location.heading,

                    recordedAt:
                        result.location.recordedAt,

                    receivedAt:
                        result.location.receivedAt
                };

                if (result.accepted) {
                    const receivers =
                        await io.in(roomName)
                            .fetchSockets();

                    for (
                        const receiver of receivers
                    ) {
                        try {
                            const receiverIdentity =
                                await verifySocketToken(
                                    receiver.handshake
                                        .auth.token
                                );

                            await requireActiveMembership(
                                data.rideId,
                                receiverIdentity.userId
                            );

                            if (
                                receiver.rooms.has(
                                    roomName
                                )
                            ) {
                                receiver.emit(
                                    'location:updated',
                                    location
                                );
                            }

                        } catch {
                            await receiver.leave(roomName);
                            receiver.emit('ride:removed', { rideId: data.rideId });
                        }
                    }
                }

                acknowledge({
                    success: true,

                    accepted: result.accepted,

                    message: result.accepted
                        ? 'Location saved'
                        : 'Older location ignored'
                });

            } catch (error) {
                handleError(
                    error,
                    acknowledge
                );

            } finally {
                locationUpdateRunning = false;
            }
        }
    );
};

module.exports = registerRideEvents;