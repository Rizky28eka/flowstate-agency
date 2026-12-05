import { useState } from 'react'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { card, field, label, primaryButton } from '../components/shared/styles'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../services/api'
import { errorMessage } from '../services/format'

export default function SettingsPage() {
    const { user, updateUser } = useAuth();
    const [name, setName] = useState(user?.name ?? '');
    const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });
    const [profileMessage, setProfileMessage] = useState('');
    const [passwordMessage, setPasswordMessage] = useState('');

    const saveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await authAPI.updateProfile(name);
            updateUser(response.data.user);
            setProfileMessage('Profile saved.');
        } catch (error) {
            setProfileMessage(errorMessage(error, 'Failed to save profile'));
        }
    };

    const savePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await authAPI.changePassword(passwords);
            localStorage.setItem('agencyflow_token', response.data.token);
            setPasswords({ current_password: '', new_password: '' });
            setPasswordMessage('Password changed.');
        } catch (error) {
            setPasswordMessage(errorMessage(error, 'Failed to change password'));
        }
    };

    return (
        <DashboardLayout>
            <h1 className="text-2xl font-bold text-slate-900 mb-8 text-left">Settings</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <form onSubmit={saveProfile} className={card}>
                    <h2 className="font-bold">Profile</h2>
                    <label className={label}>Email
                        <input disabled className={field} value={user?.email ?? ''} />
                    </label>
                    <label className={label}>Name
                        <input required className={field} value={name} onChange={(e) => setName(e.target.value)} />
                    </label>
                    {profileMessage && <p role="status" className="text-sm text-slate-600">{profileMessage}</p>}
                    <button type="submit" className={primaryButton}>Save Profile</button>
                </form>
                <form onSubmit={savePassword} className={card}>
                    <h2 className="font-bold">Password</h2>
                    <label className={label}>Current password
                        <input required type="password" autoComplete="current-password" className={field} value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
                    </label>
                    <label className={label}>New password
                        <input required minLength={8} type="password" autoComplete="new-password" className={field} value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
                    </label>
                    {passwordMessage && <p role="status" className="text-sm text-slate-600">{passwordMessage}</p>}
                    <button type="submit" className={primaryButton}>Change Password</button>
                </form>
            </div>
        </DashboardLayout>
    );
}
