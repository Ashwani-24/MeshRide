import {
    Bike,
    MapPin,
    ShieldCheck,
    WifiOff
} from 'lucide-react';

import '../styles/auth.css';

function AuthLayout({ children }) {
    return (
        <main className="auth-layout">

            <section className="auth-brand-panel">

                <div className="brand-logo">

                    <Bike size={42} />

                    <span>MeshRide.</span>

                </div>

                <div className="brand-content">

                    <span className="brand-tag">
                        BUILT FOR THE JOURNEY
                    </span>

                    <h1>
                        Every ride.
                        <br />
                        Together.
                    </h1>

                    <p>
                        Explore new roads with your group.
                        Stay connected and ride safer.
                    </p>

                    <div className="brand-features">

                        <div>
                            <MapPin size={22} />

                            <span>
                                Live location sharing
                            </span>
                        </div>

                        <div>
                            <ShieldCheck size={22} />

                            <span>
                                Group safety features
                            </span>
                        </div>

                        <div>
                            <WifiOff size={22} />

                            <span>
                                Offline-first tracking
                            </span>
                        </div>

                    </div>

                </div>

                <footer>
                    MeshRide — Stay Connected.
                    Ride Together.
                </footer>

            </section>

            <section className="auth-form-panel">

                <div className="auth-card">

                    {children}

                </div>

            </section>

        </main>
    );
}

export default AuthLayout;