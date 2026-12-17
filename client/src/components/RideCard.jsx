import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
    MapPin,
    Users,
    Copy,
    Play,
    Flag,
    ShieldCheck,
    ArrowRight,
    XCircle
} from 'lucide-react';

function RideCard({
    ride,
    loading,
    onStart,
    onComplete,
    onCancel,
    onViewMembers
}) {
    const [copyMessage, setCopyMessage] =
        useState('');

    const isLeader =
        ride.myRole === 'leader';

    const capacity =
        (ride.memberCount / ride.maxMembers) * 100;

    const copyJoinCode = async () => {
        try {
            await navigator.clipboard.writeText(
                ride.joinCode
            );

            setCopyMessage('Code copied');

        } catch {
            setCopyMessage(
                'Copy the invitation code manually'
            );
        }
    };

    return (
        <article className="ride-card">

            <div className="ride-card-header">

                <span
                    className={
                        `ride-status ${ride.status}`
                    }
                >
                    {ride.status}
                </span>

                <span className="ride-role">

                    <ShieldCheck size={16} />

                    {ride.myRole}

                </span>

            </div>

            <h2>{ride.title}</h2>

            <p>{ride.description}</p>

            <div className="ride-route">

                <MapPin size={20} />

                <span>
                    {ride.startLocation?.name}
                </span>

                <ArrowRight size={18} />

                <span>
                    {ride.destination?.name}
                </span>

            </div>

            <div className="ride-capacity">

                <div className="ride-capacity-label">

                    <Users size={18} />

                    <span>
                        {ride.memberCount} /{' '}
                        {ride.maxMembers} riders
                    </span>

                </div>

                <progress
                    className="capacity-progress"
                    value={capacity}
                    max={100}
                    aria-label="Ride capacity"
                />

            </div>

            {ride.status === 'planned' && (
                <div className="join-code-panel">

                    <div>

                        <small>Invitation code</small>

                        <h3>{ride.joinCode}</h3>

                    </div>

                    <button
                        className="icon-button"
                        aria-label="Copy invitation code"
                        onClick={copyJoinCode}
                    >
                        <Copy size={20} />
                    </button>

                    {copyMessage && (
                        <small role="status">
                            {copyMessage}
                        </small>
                    )}

                </div>
            )}

            <div className="ride-card-actions">

                <button
                    className="secondary-button"
                    disabled={loading}
                    onClick={() =>
                        onViewMembers(ride._id)
                    }
                >
                    <Users size={18} />

                    View members
                </button>

                {isLeader &&
                    ride.status === 'planned' && (
                    <>
                        <button
                            className="primary-button"
                            disabled={loading}
                            onClick={() =>
                                onStart(ride._id)
                            }
                        >
                            <Play size={18} />

                            Start ride
                        </button>

                        <button
                            className="danger-button"
                            disabled={loading}
                            onClick={() =>
                                onCancel(ride._id)
                            }
                        >
                            <XCircle size={18} />

                            Cancel ride
                        </button>
                    </>
                )}

                {isLeader &&
                    ride.status === 'active' && (
                    <button
                        className="danger-button"
                        disabled={loading}
                        onClick={() =>
                            onComplete(ride._id)
                        }
                    >
                        <Flag size={18} />

                        Complete ride
                    </button>
                )}

            </div>

            {ride.status === 'active' && (
                <Link
                    to={`/rides/${ride._id}/map`}
                    className="primary-button open-map-button"
                >
                    <MapPin size={20} />

                    Open live map
                </Link>
            )}

        </article>
    );
}

export default RideCard;