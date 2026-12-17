import { useState } from 'react';
import { Plus, X } from 'lucide-react';

const initialForm = {
    title: '',
    description: '',
    startLocation: '',
    destination: '',
    scheduledAt: '',
    maxMembers: 20
};

function CreateRideForm({
    onSubmit,
    onClose,
    loading
}) {
    const [form, setForm] =
        useState(initialForm);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (loading) {
            return;
        }

        const rideData = {
            title: form.title.trim(),

            description: form.description.trim(),

            startLocation:
                form.startLocation.trim(),

            destination:
                form.destination.trim(),

            maxMembers:
                Number(form.maxMembers)
        };

        if (form.scheduledAt) {
            rideData.scheduledAt =
                new Date(
                    form.scheduledAt
                ).toISOString();
        }

        onSubmit(rideData);
    };

    return (
        <section className="ride-form-card">

            <div className="ride-form-header">

                <h2>Create a group ride</h2>

                <button
                    type="button"
                    className="icon-button"
                    aria-label="Close create ride form"
                    disabled={loading}
                    onClick={onClose}
                >
                    <X size={22} />
                </button>

            </div>

            <form onSubmit={handleSubmit}>

                <div className="form-group">

                    <label htmlFor="title">
                        Ride name
                    </label>

                    <input
                        id="title"
                        name="title"
                        placeholder="Mountain Expedition"
                        value={form.title}
                        onChange={handleChange}
                        minLength={3}
                        maxLength={100}
                        required
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="description">
                        Description
                    </label>

                    <textarea
                        id="description"
                        name="description"
                        placeholder="Describe your adventure"
                        value={form.description}
                        onChange={handleChange}
                        maxLength={500}
                        rows={3}
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="startLocation">
                        Starting location
                    </label>

                    <input
                        id="startLocation"
                        name="startLocation"
                        placeholder="Ghaziabad"
                        value={form.startLocation}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={150}
                        required
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="destination">
                        Destination
                    </label>

                    <input
                        id="destination"
                        name="destination"
                        placeholder="Rishikesh"
                        value={form.destination}
                        onChange={handleChange}
                        minLength={2}
                        maxLength={150}
                        required
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="scheduledAt">
                        Scheduled date (optional)
                    </label>

                    <input
                        id="scheduledAt"
                        name="scheduledAt"
                        type="datetime-local"
                        value={form.scheduledAt}
                        onChange={handleChange}
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="maxMembers">
                        Maximum riders
                    </label>

                    <input
                        id="maxMembers"
                        name="maxMembers"
                        type="number"
                        min={2}
                        max={50}
                        value={form.maxMembers}
                        onChange={handleChange}
                        required
                    />

                </div>

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                >
                    <Plus size={20} />

                    {loading
                        ? 'Creating ride...'
                        : 'Create group ride'
                    }

                </button>

            </form>

        </section>
    );
}

export default CreateRideForm;