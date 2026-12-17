const mongoose = require('mongoose');

const Ride = require('../models/ride');
const RideMember = require('../models/rideMember');
const RiderLocation = require('../models/riderLocation');

class LocationError extends Error {
    constructor(message, statusCode) {
        super(message);

        this.name = 'LocationError';
        this.statusCode = statusCode;
    }
}

const requireActiveMembership = async (
    rideId,
    userId,
    session = null
) => {
    if (!mongoose.isValidObjectId(rideId)) {
        throw new LocationError(
            'Invalid ride ID',
            400
        );
    }

    const membership = await RideMember.findOne({
        rideId,
        userId
    }).session(session);

    if (!membership) {
        throw new LocationError(
            'You are not a member of this ride',
            403
        );
    }

    const ride = await Ride.findById(
        rideId
    ).session(session);

    if (!ride || ride.status !== 'active') {
        throw new LocationError(
            'Ride is not active',
            409
        );
    }

    return membership;
};

const saveLocation = async (userId, data) => {
    const recordedAt = new Date(data.timestamp);

    const receivedAt = new Date();

    if (
        !Number.isFinite(recordedAt.getTime()) ||
        recordedAt.getTime() > receivedAt.getTime() + 30000 ||
        recordedAt.getTime() < receivedAt.getTime() - 24 * 60 * 60 * 1000
    ) {
        throw new LocationError(
            'Location timestamp is outside the accepted window',
            400
        );
    }

    const write = () => mongoose.connection.transaction(
        async (session) => {
            await requireActiveMembership(
                data.rideId,
                userId,
                session
            );

            const existing =
                await RiderLocation.findOne({
                    rideId: data.rideId,
                    userId
                }).session(session);

            if (
                existing &&
                existing.recordedAt >= recordedAt
            ) {
                return {
                    accepted: false,
                    location: existing
                };
            }

            const locationData = {
                latitude: data.latitude,

                longitude: data.longitude,

                accuracy: data.accuracy,

                speed: data.speed ?? null,

                heading: data.heading ?? null,

                recordedAt,

                receivedAt
            };

            if (existing) {
                existing.set(locationData);

                await existing.save({
                    session
                });

                return {
                    accepted: true,
                    location: existing
                };
            }

            const [location] =
                await RiderLocation.create(
                    [
                        {
                            rideId: data.rideId,
                            userId,
                            ...locationData
                        }
                    ],
                    {
                        session
                    }
                );

            return {
                accepted: true,
                location
            };
        }
    );
    try { return await write(); }
    catch (error) {
        if (error.code !== 11000) throw error;
        return write();
    }
};

const getRideLocations = async (
    rideId,
    userId
) => {
    await requireActiveMembership(
        rideId,
        userId
    );

    return RiderLocation.find({
        rideId
    })
        .populate('userId', 'name')
        .select(
            'rideId userId latitude longitude ' +
            'accuracy speed heading recordedAt receivedAt'
        )
        .lean();
};

module.exports = {
    LocationError,
    requireActiveMembership,
    saveLocation,
    getRideLocations
};