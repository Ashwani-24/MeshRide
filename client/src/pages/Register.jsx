import { useState } from 'react';

import {
    Link,
    Navigate,
    useNavigate
} from 'react-router-dom';

import {
    ArrowRight,
    Eye,
    EyeOff
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';

function Register() {
    const navigate = useNavigate();

    const {
        register,
        isAuthenticated,
        loading: authLoading
    } = useAuth();

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState('');

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (loading) {
            return;
        }

        setError('');

        if (form.name.trim().length < 2) {
            setError('Enter a valid full name');
            return;
        }

        if (form.password.length < 8) {
            setError(
                'Password must contain at least 8 characters'
            );

            return;
        }

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            await register({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password
            });

            navigate('/login', {
                replace: true
            });

        } catch (error) {
            setError(
                error.response?.data?.errors?.[0]?.message ||
                error.response?.data?.message ||
                'Registration failed. Please try again.'
            );

        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return (
            <div className="loading-screen">
                Checking your session...
            </div>
        );
    }

    if (isAuthenticated) {
        return (
            <Navigate
                to="/dashboard"
                replace
            />
        );
    }

    return (
        <AuthLayout>

            <span className="form-eyebrow">
                BECOME A RIDER
            </span>

            <h2>Join the ride.</h2>

            <p className="form-description">
                Create your MeshRide account.
            </p>

            {error && (
                <div
                    className="error-message"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>

                <div className="form-group">

                    <label htmlFor="name">
                        Full name
                    </label>

                    <input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Enter your full name"
                        value={form.name}
                        onChange={handleChange}
                        autoComplete="name"
                        required
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="email">
                        Email address
                    </label>

                    <input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="rider@example.com"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                    />

                </div>

                <div className="form-group">

                    <label htmlFor="password">
                        Password
                    </label>

                    <div className="password-field">

                        <input
                            id="password"
                            name="password"
                            type={
                                showPassword
                                    ? 'text'
                                    : 'password'
                            }
                            placeholder="Minimum 8 characters"
                            value={form.password}
                            onChange={handleChange}
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            aria-label={
                                showPassword
                                    ? 'Hide passwords'
                                    : 'Show passwords'
                            }
                            onClick={() =>
                                setShowPassword(
                                    (previous) => !previous
                                )
                            }
                        >
                            {showPassword
                                ? <EyeOff size={20} />
                                : <Eye size={20} />
                            }
                        </button>

                    </div>

                </div>

                <div className="form-group">

                    <label htmlFor="confirmPassword">
                        Confirm password
                    </label>

                    <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={
                            showPassword
                                ? 'text'
                                : 'password'
                        }
                        placeholder="Confirm your password"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        required
                    />

                </div>

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                >
                    {loading
                        ? 'Creating account...'
                        : 'Create account'
                    }

                    <ArrowRight size={18} />
                </button>

            </form>

            <p className="auth-switch">

                Already a rider?{' '}

                <Link to="/login">
                    Sign in
                </Link>

            </p>

        </AuthLayout>
    );
}

export default Register;