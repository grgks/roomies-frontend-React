import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from '@/components/ui/dialog';
import {
    Settings,
    Key,
    Globe,
    LogOut,
    ChevronDown,
    ChevronUp,
    Pencil,
    User as UserIcon,
    CircleHelp,
    Home,
    Trash2
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import useAuth from '@/hooks/useAuth';
import keycloak from '@/services/keycloakService';
import { getCurrentRoommate, updateRoommateMe } from '@/api/roommateApi';
import { getMyHouse, updateHouse } from '@/api/houseApi';
import {deleteMe, getMe} from '@/api/userApi';
import { updateUserAvatar } from '@/services/userService';
import { useTranslation } from 'react-i18next';
import { AVATARS, DELETE_ACCOUNT_PATH } from '@/utils/constants';
import { Gender } from '@/types/enums';
import { RoommateUpdateSchema } from '@/types';
import type { Roommate, RoommateUpdate, House } from '@/types';
import { Link } from 'react-router-dom';
import InlineError from '@/components/InlineError';
import SearchSettingsSection from '@/components/search/SearchSettingsSection';
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal.tsx";


const SettingsModal = () => {
    const [open, setOpen] = useState(false);
    const [roommate, setRoommate] = useState<Roommate | null>(null);
    const [currentAvatarId, setCurrentAvatarId] = useState<string>('avatar_1');
    const [showAvatarPicker, setShowAvatarPicker] = useState(false);
    const [avatarLoading, setAvatarLoading] = useState(false);
    const [showProfileForm, setShowProfileForm] = useState(false);
    const [profileSuccess, setProfileSuccess] = useState(false);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [house, setHouse] = useState<House | null>(null);
    const [houseToggleLoading, setHouseToggleLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);                        // bumped by "Try again" to re-run the load
    const [actionError, setActionError] = useState<string | null>(null); // i18n key: avatar / house visibility failed


    const { logout, userEmail, setAvatarId, isAdmin } = useAuth();

    const { t, i18n } = useTranslation();
    // startsWith: a new browser reports "el-GR", not "el". Same check as PrivacyPage
    const isGreek = i18n.language.startsWith('el');

    const {
        register: registerProfile,
        handleSubmit: handleProfileSubmit,
        reset: resetProfile,
        formState: { errors: profileErrors, isSubmitting: profileSubmitting },
    } = useForm<RoommateUpdate>({
        resolver: zodResolver(RoommateUpdateSchema(t)) as never,
    });

    useEffect(() => {
        if (roommate) {
            resetProfile({
                firstname: roommate.firstname,
                lastname: roommate.lastname,
                gender: roommate.gender,
                activeAtSearch: roommate.activeAtSearch ?? true,
            });
        }
    }, [roommate, resetProfile]);

    useEffect(() => {
        if (open) {
            const load = async () => {
                setLoadError(false); // clear a previous failure (retry / reopen)
                try {
                    const [roommateData, userData, houseData] = await Promise.all([
                        getCurrentRoommate(),
                        getMe(),
                        getMyHouse().catch(() => null), // the user may not have a house: never blocks the modal
                    ]);
                    setRoommate(roommateData);
                    setCurrentAvatarId(userData.avatarId);
                    setHouse(houseData);
                } catch (err) {
                    // roommate or user failed: inline error with "Try again", the profile form stays disabled
                    console.error('Could not load settings data', err);
                    setLoadError(true);
                }
            };
            void load(); // errors handled above
        } else {
            setShowAvatarPicker(false);
            setShowProfileForm(false);
            setProfileSuccess(false);
            setProfileError(null);
            setActionError(null);
            setHouse(null);
        }
    }, [open, reloadKey]); // reloadKey: bumped by "Try again"

    const currentAvatar = AVATARS.find(a => a.id === currentAvatarId);

    const initials = roommate
        ? `${roommate.firstname[0]}${roommate.lastname[0]}`.toUpperCase()
        : userEmail?.[0]?.toUpperCase() ?? '?';

    const toggleLanguage = () => {
        i18n.changeLanguage(isGreek ? 'en' : 'el')
            .catch(err => console.error('Could not change language', err)); // the current language simply stays
    };

    const handleAvatarSelect = async (avatarId: string) => {
        setAvatarLoading(true);
        setActionError(null); // clear a previous failure on a new attempt
        try {
            await updateUserAvatar(avatarId);
            setCurrentAvatarId(avatarId);
            setAvatarId(avatarId); // the Header reads it from the auth context
            setShowAvatarPicker(false);
        } catch {
            // avatar stays the same and the picker stays open; tell the user why
            setActionError('somethingWentWrong');
        } finally {
            setAvatarLoading(false);
        }
    };

    const onUpdateProfile = async (data: RoommateUpdate) => {
        setProfileError(null);
        try {
            const updated = await updateRoommateMe(data);
            setRoommate(updated);
            setProfileSuccess(true);
            setShowProfileForm(false);
        } catch {
            setProfileError('couldNotUpdateProfile'); // i18n key, translated at render
        }
    };

    const onToggleHouseSearch = async () => {
        if (!house || !roommate) return;
        setHouseToggleLoading(true);
        setActionError(null); // clear a previous failure on a new attempt
        try {
            const updated = await updateHouse(house.id, {
                address: house.address,
                addressNumber: house.addressNumber,
                apartment: house.apartment,
                numOfRooms: house.numOfRooms,
                activeAtSearch: !house.activeAtSearch,
            });
            setHouse(updated);
        } catch {
            // the switch stays as it was (house unchanged); tell the user why
            setActionError('somethingWentWrong');
        } finally {
            setHouseToggleLoading(false);
        }
    };

    // a failure is shown by ConfirmDeleteModal; logout runs only if the account was really closed
    const handleDeactivateAccount = async () => {
        await deleteMe();
        logout();
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button className="text-white/70 hover:text-white transition" title={t('settings')} aria-label={t('settings')}>
                    <Settings size={18} />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogDescription className="sr-only">{t('userSettings')}</DialogDescription>
                <DialogHeader>
                    <DialogTitle>{t('settings')}</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-3 mt-2">

                    {/* Profile */}
                    <div className="flex items-center gap-3 pb-3 border-b">
                        <div className="relative group">
                            {currentAvatar ? (
                                <img
                                    src={currentAvatar.url}
                                    alt="avatar"
                                    className="w-11 h-11 rounded-full object-cover cursor-pointer"
                                    onClick={() => setShowAvatarPicker(p => !p)}
                                />
                            ) : (
                                <div
                                    className="w-11 h-11 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-base cursor-pointer"
                                    onClick={() => setShowAvatarPicker(p => !p)}>
                                    {initials}
                                </div>
                            )}
                            <div
                                onClick={() => setShowAvatarPicker(p => !p)}
                                className="absolute inset-0 rounded-full bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer">
                                <Pencil size={13} className="text-white" />
                            </div>
                        </div>
                        <div>
                            {roommate ? (
                                <p className="font-semibold text-sm text-slate-800">
                                    {roommate.firstname} {roommate.lastname}
                                </p>
                            ) : loadError ? (
                                // load failed: not "Loading..." forever; the rest of the modal (language, logout...) still works
                                <InlineError message={t('couldNotLoadData')} onRetry={() => setReloadKey(k => k + 1)} />
                            ) : (
                                <p className="text-slate-400 text-sm">{t('loading')}</p>
                            )}
                            <p className="text-xs text-slate-500">{userEmail}</p>
                        </div>
                    </div>

                    {/* avatar / house visibility failed: one message for the small actions, same pattern as the pages */}
                    {actionError && (
                        <p className="text-xs text-red-500" role="alert">{t(actionError)}</p>
                    )}

                    {/* Avatar Picker */}
                    {showAvatarPicker && (
                        <div className="flex flex-wrap gap-2 pb-3 border-b">
                            {AVATARS.map(avatar => (
                                <button
                                    key={avatar.id}
                                    disabled={avatarLoading}
                                    onClick={() => handleAvatarSelect(avatar.id)}
                                    className={`w-10 h-10 rounded-full overflow-hidden border-2 transition cursor-pointer
                                        ${currentAvatarId === avatar.id
                                        ? 'border-purple-500 scale-110'
                                        : 'border-transparent hover:border-purple-300'
                                    } disabled:opacity-50`}>
                                    <img src={avatar.url} alt={avatar.id} className="w-full h-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Update Profile */}
                    <div className="flex flex-col gap-2 py-2 border-b">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <UserIcon size={16} className="text-slate-500" />
                                <p className="text-sm font-medium text-slate-700">{t('updateProfile')}</p>
                            </div>
                            <button
                                onClick={() => { setShowProfileForm(p => !p); setProfileError(null); }}
                                disabled={!roommate} // the form is only usable once it is filled with the user's current data
                                className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200
                                text-slate-700 transition cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed">
                                {showProfileForm ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                {showProfileForm ? t('cancel') : t('change')}
                            </button>
                        </div>

                        {profileSuccess && (
                            <p className="text-xs text-green-600 pl-7">{t('profileUpdatedSuccessfully')}</p>
                        )}

                        {showProfileForm && (
                            <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="flex flex-col gap-2 pl-7 mt-1">
                                <div>
                                    <input
                                        placeholder={t('firstname')}
                                        {...registerProfile('firstname')}
                                        className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-400"
                                    />
                                    {profileErrors.firstname && (
                                        <p className="text-xs text-red-500 mt-0.5">{profileErrors.firstname.message}</p>
                                    )}
                                </div>
                                <div>
                                    <input
                                        placeholder={t('lastname')}
                                        {...registerProfile('lastname')}
                                        className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-400"
                                    />
                                    {profileErrors.lastname && (
                                        <p className="text-xs text-red-500 mt-0.5">{profileErrors.lastname.message}</p>
                                    )}
                                </div>
                                <div>
                                    <select
                                        {...registerProfile('gender')}
                                        className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-400"
                                    >
                                        {Object.values(Gender).map(g => (
                                            <option key={g} value={g}>{t(g)}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Active at search toggle */}
                                <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                                    <div className="flex flex-col">
                                        <span className="text-sm text-slate-700">{t('visibleInSearch')}</span>
                                        <span className="text-xs text-slate-400">{t('visibleInSearchHint')}</span>
                                    </div>
                                    <input
                                        type="checkbox"
                                        {...registerProfile('activeAtSearch')}
                                        className="w-4 h-4 accent-purple-600 cursor-pointer"
                                    />
                                </label>

                                {profileError && (
                                    <p className="text-xs text-red-500" role="alert">{t(profileError)}</p>
                                )}
                                <button
                                    type="submit"
                                    disabled={profileSubmitting}
                                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 rounded-lg transition disabled:opacity-50 cursor-pointer">
                                    {profileSubmitting ? t('saving') : t('saveChanges')}
                                </button>
                            </form>
                        )}
                    </div>

                    {/* Change Password */}
                    {/* Handled by Keycloak (Application Initiated Action UPDATE_PASSWORD): Keycloak asks for re-authentication
                        if the login is old, applies the password policy and brute-force protection, and redirects back here.
                        The backend never sees passwords; no password grant needed (Direct access grants stay OFF). */}
                    <div className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                            <Key size={16} className="text-slate-500" />
                            <p className="text-sm font-medium text-slate-700">{t('changePassword')}</p>
                        </div>
                        <button
                            onClick={() => {
                                keycloak.login({ action: 'UPDATE_PASSWORD', redirectUri: window.location.href })
                                    .catch(err => console.error('Keycloak password redirect failed', err)); // same as login in AuthProvider
                            }}
                            className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer">
                            {t('change')}
                        </button>
                    </div>


                    <SearchSettingsSection />

                    {/* House Search Visibility. Owner only */}
                    {house && roommate && house.ownerId === roommate.id && (
                        <div className="flex items-center justify-between py-2 border-t">
                            <div className="flex items-center gap-3">
                                <Home size={16} className="text-slate-500" />
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium text-slate-700">{t('houseVisibleInSearch')}</span>
                                    <span className="text-xs text-slate-400">{t('houseVisibleInSearchHint')}</span>
                                </div>
                            </div>
                            <button
                                onClick={onToggleHouseSearch}
                                disabled={houseToggleLoading}
                                className={`flex-shrink-0 w-11 h-6 rounded-full transition relative cursor-pointer disabled:opacity-50 ${
                                    house.activeAtSearch ? 'bg-purple-600' : 'bg-slate-300'
                                }`}
                                >
                                <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                    house.activeAtSearch ? 'translate-x-5' : 'translate-x-0'
                                }`} />
                            </button>
                        </div>
                    )}

                    {/* Language */}
                    <div className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                            <Globe size={16} className="text-slate-500" />
                            <div>
                                <p className="text-sm font-medium text-slate-700">{t('language')}</p>
                                <p className="text-xs text-slate-400">
                                    {isGreek ? 'Ελληνικά' : 'English'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={toggleLanguage}
                            className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition cursor-pointer">
                            {isGreek ? 'EN' : 'EL'}
                        </button>
                    </div>

                    {/* Help */}
                    <div className="flex items-center justify-between py-2 border-t">
                        <div className="flex items-center gap-3">
                            <CircleHelp size={16} className="text-blue-400" />
                            <div>
                                <p className="text-sm font-medium text-slate-700">{t("help")}</p>
                                <p className="text-xs text-slate-400">{t("helpDescription")}</p>
                            </div>
                        </div>

                        <Link
                            to="/instructions"
                            className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition cursor-pointer"
                        >
                            {t("open")}
                        </Link>
                    </div>

                    {/* Deactivate Account */}
                    <div className="flex items-center justify-between py-2 border-t">
                        <div className="flex items-center gap-3">
                            <UserIcon size={16} className="text-orange-400" />
                            <p className="text-sm font-medium text-slate-700">{t('deactivateAccount')}</p>
                        </div>
                        <ConfirmDeleteModal
                            onConfirm={handleDeactivateAccount}
                            title={t('deactivateAccount')}
                            message={t('deactivateAccountWarning')}
                            confirmLabel={t('deactivate')}
                            triggerIcon={<span className="text-xs px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-500 transition cursor-pointer">{t('deactivate')}</span>}
                        />
                    </div>

                    {/* Delete Account. Opens DeleteAccountModal through the URL. Hidden from admins: the backend refuses them */}
                    {!isAdmin && (
                        <div className="flex items-center justify-between py-2 border-t">
                            <div className="flex items-center gap-3">
                                <Trash2 size={16} className="text-red-400" />
                                <p className="text-sm font-medium text-slate-700">{t('deleteAccount')}</p>
                            </div>
                            <Link
                                to={DELETE_ACCOUNT_PATH}
                                onClick={() => setOpen(false)}
                                className="text-xs px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition cursor-pointer whitespace-nowrap"
                            >
                                {t('deletePermanently')}
                            </Link>
                        </div>
                    )}

                    {/* Logout */}
                    <div className="flex items-center justify-between py-2 pt-3 border-t">
                        <div className="flex items-center gap-3">
                            <LogOut size={16} className="text-red-400" />
                            <p className="text-sm font-medium text-slate-700">{t('logout')}</p>
                        </div>
                        <button
                            onClick={logout}
                            className="text-xs px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition cursor-pointer">
                            {t('logout')}
                        </button>
                    </div>

                </div>
            </DialogContent>
        </Dialog>
    );
};

export default SettingsModal;