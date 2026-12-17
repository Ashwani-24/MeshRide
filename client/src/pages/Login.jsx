import { useState } from 'react';

import {
    Link,
    Navigate,
    useNavigate
} from 'react-router-dom';

import {
    Eye,
    EyeOff,
    ArrowRight
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';

function Login() {
    const navigate = useNavigate();

    const {
        login,
        isAuthenticated,
        loading: authLoading
    } = useAuth();

    const [form, setForm] = useState({
        email: '',
        password: ''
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
        setLoading(true);

        try {
            await login({
                email: form.email.trim(),
                password: form.password
            });

            navigate('/dashboard', {
                replace: true
            });

        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to login. Please try again.'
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
                RIDER ACCESS
            </span>

            <h2>Welcome back.</h2>

            <p className="form-description">
                Your next adventure awaits.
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
                            placeholder="Enter your password"
                            value={form.password}
                            onChange={handleChange}
                            autoComplete="current-password"
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            aria-label={
                                showPassword
                                    ? 'Hide password'
                                    : 'Show password'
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

                <button
                    type="submit"
                    className="primary-button"
                    disabled={loading}
                >
                    {loading
                        ? 'Signing in...'
                        : 'Sign in'
                    }

                    <ArrowRight size={18} />
                </button>

            </form>

            <p className="auth-switch">

                New to MeshRide?{' '}

                <Link to="/register">
                    Create an account
                </Link>

            </p>

        </AuthLayout>
    );
}

export default Login;