import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout({ user, onLogout }) {
    return (
        <div className="app-layout">
            <Sidebar user={user} onLogout={onLogout} />
            <div className="main-area">
                <Header />
                <main className="main-content animate-in">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
