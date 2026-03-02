import React from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { logoutUser, getCurrentUser } from '../utils/auth';
import { Activity, LogOut, LayoutDashboard, Upload, History, Syringe, Pill, BarChart3, User, Users, CalendarDays, FileImage } from 'lucide-react';

export default function Layout() {
    const navigate = useNavigate();
    const user = getCurrentUser();

    const handleLogout = () => {
        logoutUser();
        navigate('/login');
    };

    const initials = (user?.name || user?.email || 'U')
        .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

    const patientLinks = [
        { to: '/patient', icon: <LayoutDashboard size={16} />, label: 'Dashboard', end: true },
        { to: '/patient/profile', icon: <User size={16} />, label: 'Health Profile' },
        { to: '/patient/vitals', icon: <Activity size={16} />, label: 'Vitals Log' },
        { to: '/patient/appointments', icon: <CalendarDays size={16} />, label: 'Appointments' },
        { to: '/patient/upload', icon: <Upload size={16} />, label: 'AI Scanner' },
        { to: '/patient/prescriptions', icon: <FileImage size={16} />, label: 'Documents' },
        { to: '/patient/history', icon: <History size={16} />, label: 'History' },
        { to: '/patient/vaccination', icon: <Syringe size={16} />, label: 'Vaccinations' },
        { to: '/patient/medication', icon: <Pill size={16} />, label: 'Medications' },
        { to: '/patient/analytics', icon: <BarChart3 size={16} />, label: 'Lab Analytics' },
    ];

    const doctorLinks = [
        { to: '/doctor', icon: <Users size={16} />, label: 'Patients', end: true },
        { to: '/doctor/profile', icon: <User size={16} />, label: 'Profile' },
    ];

    const links = user?.role === 'doctor' ? doctorLinks : patientLinks;

    return (
        <div>
            {/* Top Navigation */}
            <nav className="app-nav">
                <div className="app-nav-inner">
                    <Link to="/" className="app-nav-logo">
                        <div className="app-nav-logo-icon"><Activity size={18} /></div>
                        <span className="app-nav-logo-text">HealthTrack</span>
                    </Link>
                    <div className="app-nav-right">
                        <Link to={`/${user?.role}/profile`} className="app-nav-user">
                            <div className="app-nav-avatar">{initials}</div>
                            <div>
                                <div className="app-nav-name">{user?.name || user?.email?.split('@')[0] || 'User'}</div>
                                <div className="app-nav-role">{user?.role || 'patient'}</div>
                            </div>
                        </Link>
                        <button className="app-nav-logout" onClick={handleLogout} title="Sign out">
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </nav>

            {/* Content */}
            <div className="app-main">
                <div className="page-with-sidebar">
                    {/* Sidebar */}
                    <aside className="sidebar">
                        {links.map(({ to, icon, label, end }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
                            >
                                {icon} {label}
                            </NavLink>
                        ))}
                    </aside>

                    {/* Page Content */}
                    <div className="sidebar-content">
                        <Outlet />
                    </div>
                </div>
            </div>
        </div>
    );
}
