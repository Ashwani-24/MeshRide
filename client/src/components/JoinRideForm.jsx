import { useState } from 'react';

import {
    Users,
    X,
    ArrowRight
} from 'lucide-react';

function JoinRideForm({
    onSubmit,
    onClose,
    loading
}) {
    const [joinCode, setJoinCode] =
        useState('');

    const handleSubmit = (event) => {
        event.preventDefault();

        if (loading) {
            return;
        }

        onSubmit(
            joinCode.trim().toUpperCase()
        );
    };

    return (
        <section className="ride-form-card">

            <div className="ride-form-header">

                <h2>Join a group ride</h2>

                <button
                    type="button"
                    className="icon-button"
                    aria-label="Close join ride form"
                    disabled={loading}
                    onClick={onClose}
                >
                    <X size={22} />
                </button>

            </div>

            <div className="join-ride-icon">
                <Users size={48} />
            </div>

            <p className="form-description">
                Enter the invitation code shared
                by your ride leader.
            </p>

            <form onSubmit={handleSubmit}>

                <div className="form-group">

                    <label htmlFor="joinCode">
                        Invitation code
                    </label>

                    <input
                        id="joinCode"
                        name="joinCode"
                        className="join-code-input"
                        placeholder="MRXXXXXX"
                        value={joinCode}
                        onChange={(event) =>
                            setJoinCode(
                                event.target.value
                                    .toUpperCase()
                            )
                        }
                        maxLength={8}
                        minLength={8}
                        pattern="MR[A-HJ-NP-Z2-9]{6}"
                        autoComplete="off"
                        required
                    />

                </div>

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                >
                    {loading
                        ? 'Joining ride...'
                        : 'Join group ride'
                    }

                    <ArrowRight size={20} />

                </button>

            </form>

        </section>
    );
}

export default JoinRideForm;