const mongoose = require('mongoose');

const Ride = require('../models/ride');
const RideMember = require('../models/rideMember');

const {
    generateJoinCode
} = require('../utils/generateJoinCode');

class RideError extends Error {
    constructor(message, statusCode) {
        super(message);

        this.name = 'RideError';
        this.statusCode = statusCode;
    }
}

const createRide = async (userId, data) => {
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            return await mongoose.connection.transaction(
                async (session) => {
                    const [ride] = await Ride.create(
                        [
                            {
                                title: data.title,

                                description: data.description,

                                leaderId: userId,

                                joinCode: generateJoinCode(),

                                startLocation: {
                                    name: data.startLocation
                                },

                                destination: {
                                    name: data.destination
                                },

                                scheduledAt:
                                    data.scheduledAt || null,

                                maxMembers: data.maxMembers,

                                memberCount: 1,

                                status: 'planned'
                            }
                        ],
                        {
                            session
                        }
                    );

                    await RideMember.create(
                        [
                            {
                                rideId: ride._id,
                                userId,
                                role: 'leader'
                            }
                        ],
                        {
                            session
                        }
                    );

                    return ride;
                }
            );

        } catch (error) {
            if (
                error.code === 11000 &&
                error.keyPattern?.joinCode
            ) {
                continue;
            }

            throw error;
        }
    }

    throw new RideError(
        'Unable to generate a unique joining code',
        503
    );
};

const joinRide = async (userId, joinCode) => {
    return mongoose.connection.transaction(
        async (session) => {
            const ride = await Ride.findOne({
                joinCode
            }).session(session);

            if (!ride) {
                throw new RideError(
                    'Invalid ride joining code',
                    404
                );
            }

            const existingMember =
                await RideMember.findOne({
                    rideId: ride._id,
                    userId
                }).session(session);

            if (existingMember) {
                return {
                    ride,
                    alreadyJoined: true
                };
            }

            if (ride.status !== 'planned') {
                throw new RideError(
                    'This ride is not accepting new members',
                    409
                );
            }

            const updatedRide =
                await Ride.findOneAndUpdate(
                    {
                        _id: ride._id,

                        status: 'planned',

                        $expr: {
                            $lt: [
                                '$memberCount',
                                '$maxMembers'
                            ]
                        }
                    },
                    {
                        $inc: {
                            memberCount: 1
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

            if (!updatedRide) {
                throw new RideError(
                    'Ride is full or no longer accepting members',
                    409
                );
            }

            await RideMember.create(
                [
                    {
                        rideId: ride._id,
                        userId,
                        role: 'member'
                    }
                ],
                {
                    session
                }
            );

            return {
                ride: updatedRide,
                alreadyJoined: false
            };
        }
    );
};

const requireRideMembership = async (
    rideId,
    userId
) => {
    if (!mongoose.isValidObjectId(rideId)) {
        throw new RideError(
            'Invalid ride ID',
            400
        );
    }

    const membership = await RideMember.findOne({
        rideId,
        userId
    });

    if (!membership) {
        throw new RideError(
            'You do not have access to this ride',
            403
        );
    }

    return membership;
};

const getMyRides = async (userId) => {
    const memberships = await RideMember.find({
        userId
    })
        .populate('rideId')
        .sort({
            createdAt: -1
        })
        .lean();

    return memberships
        .filter((membership) => membership.rideId)
        .map((membership) => ({
            ...membership.rideId,
            myRole: membership.role
        }));
};

const getRideDetails = async (
    rideId,
    userId
) => {
    const membership =
        await requireRideMembership(
            rideId,
            userId
        );

    const ride = await Ride.findById(
        rideId
    ).lean();

    if (!ride) {
        throw new RideError(
            'Ride not found',
            404
        );
    }

    return {
        ...ride,
        myRole: membership.role
    };
};

const getRideMembers = async (
    rideId,
    userId
) => {
    await requireRideMembership(
        rideId,
        userId
    );

    return RideMember.find({
        rideId
    })
        .populate(
            'userId',
            'name profilePhoto motorcycle'
        )
        .select(
            'userId role joinedAt'
        )
        .sort({
            joinedAt: 1
        })
        .lean();
};

const updateRideStatus = async (
    rideId,
    userId,
    currentStatus,
    nextStatus,
    additionalFields = {}
) => {
    if (!mongoose.isValidObjectId(rideId)) {
        throw new RideError(
            'Invalid ride ID',
            400
        );
    }

    const ride = await Ride.findOneAndUpdate(
        {
            _id: rideId,
            leaderId: userId,
            status: currentStatus
        },
        {
            $set: {
                status: nextStatus,
                ...additionalFields
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (ride) {
        return ride;
    }

    const existingRide = await Ride.findOne({
        _id: rideId,
        leaderId: userId
    });

    if (!existingRide) {
        throw new RideError(
            'Only the ride leader can perform this action',
            403
        );
    }

    if (existingRide.status === nextStatus) {
        return existingRide;
    }

    throw new RideError(
        'Invalid ride status transition',
        409
    );
};

module.exports = {
    RideError,
    createRide,
    joinRide,
    getMyRides,
    getRideDetails,
    getRideMembers,
    requireRideMembership,
    updateRideStatus
};