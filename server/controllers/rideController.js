const {
    createRideSchema,
    joinRideSchema
} = require('../validators/rideValidator');

const rideService = require(
    '../services/rideService'
);

const handleError = (res, error) => {
    if (error instanceof rideService.RideError) {
        return res.status(
            error.statusCode
        ).json({
            success: false,
            message: error.message
        });
    }

    console.error(
        'Ride operation failed:',
        error.message
    );

    return res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
};

const createRide = async (req, res) => {
    try {
        const validation =
            createRideSchema.safeParse(
                req.body
            );

        if (!validation.success) {
            return res.status(400).json({
                success: false,

                message: 'Validation failed',

                errors: validation.error.issues.map(
                    (issue) => ({
                        field: issue.path.join('.'),
                        message: issue.message
                    })
                )
            });
        }

        const ride = await rideService.createRide(
            req.user._id,
            validation.data
        );

        return res.status(201).json({
            success: true,
            message: 'Ride created successfully',
            ride
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const joinRide = async (req, res) => {
    try {
        const validation =
            joinRideSchema.safeParse(
                req.body
            );

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Invalid joining code'
            });
        }

        const result = await rideService.joinRide(
            req.user._id,
            validation.data.joinCode
        );

        return res.status(200).json({
            success: true,

            message: result.alreadyJoined
                ? 'You have already joined this ride'
                : 'Ride joined successfully',

            ride: result.ride,

            alreadyJoined: result.alreadyJoined
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const getMyRides = async (req, res) => {
    try {
        const rides = await rideService.getMyRides(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            count: rides.length,
            rides
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const getRideDetails = async (req, res) => {
    try {
        const ride =
            await rideService.getRideDetails(
                req.params.rideId,
                req.user._id
            );

        return res.status(200).json({
            success: true,
            ride
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const getRideMembers = async (req, res) => {
    try {
        const members =
            await rideService.getRideMembers(
                req.params.rideId,
                req.user._id
            );

        return res.status(200).json({
            success: true,
            count: members.length,
            members
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const startRide = async (req, res) => {
    try {
        const ride =
            await rideService.updateRideStatus(
                req.params.rideId,
                req.user._id,
                'planned',
                'active',
                {
                    startedAt: new Date()
                }
            );

        return res.status(200).json({
            success: true,
            message: 'Ride started successfully',
            ride
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const completeRide = async (req, res) => {
    try {
        const ride =
            await rideService.updateRideStatus(
                req.params.rideId,
                req.user._id,
                'active',
                'completed',
                {
                    completedAt: new Date()
                }
            );

        return res.status(200).json({
            success: true,
            message: 'Ride completed successfully',
            ride
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const cancelRide = async (req, res) => {
    try {
        const ride =
            await rideService.updateRideStatus(
                req.params.rideId,
                req.user._id,
                'planned',
                'cancelled'
            );

        return res.status(200).json({
            success: true,
            message: 'Ride cancelled successfully',
            ride
        });

    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createRide,
    joinRide,
    getMyRides,
    getRideDetails,
    getRideMembers,
    startRide,
    completeRide,
    cancelRide
};