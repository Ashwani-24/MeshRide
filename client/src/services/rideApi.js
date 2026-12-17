import api from './api';

const request = async (
    accessToken,
    method,
    url,
    data
) => {
    const response = await api({
        method,
        url,
        data,

        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    });

    return response.data;
};

export const rideApi = {

    createRide(accessToken, data) {
        return request(
            accessToken,
            'post',
            '/rides',
            data
        );
    },

    joinRide(accessToken, joinCode) {
        return request(
            accessToken,
            'post',
            '/rides/join',
            { joinCode }
        );
    },

    getMyRides(accessToken) {
        return request(
            accessToken,
            'get',
            '/rides/my'
        );
    },

    getRideDetails(accessToken, rideId) {
        return request(
            accessToken,
            'get',
            `/rides/${rideId}`
        );
    },

    getRideMembers(accessToken, rideId) {
        return request(
            accessToken,
            'get',
            `/rides/${rideId}/members`
        );
    },

    startRide(accessToken, rideId) {
        return request(
            accessToken,
            'patch',
            `/rides/${rideId}/start`
        );
    },

    completeRide(accessToken, rideId) {
        return request(
            accessToken,
            'patch',
            `/rides/${rideId}/complete`
        );
    },

    cancelRide(accessToken, rideId) {
        return request(
            accessToken,
            'patch',
            `/rides/${rideId}/cancel`
        );
    }
};