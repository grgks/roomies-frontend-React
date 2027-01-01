import { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { reactivateMe } from '@/api/userApi';
import useAuth from '@/hooks/useAuth.ts';
import usePageTitle from '@/hooks/usePageTitle.ts';
import {DELETE_ACCOUNT_PATH} from "@/utils/constants.ts";

const DeactivatedAccountPage = () => {
    const { t } = useTranslation();
    const { logout } = useAuth();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null); // i18n key, translated at render

    usePageTitle(t('accountDeactivatedTitle'));

    const handleReactivate = async () => {
        setSubmitting(true);
        setError(null); // clear a previous failure on a new attempt
        try {
            await reactivateMe();
            window.location.href = '/'; // full reload: the app starts again with an open account
        } catch (err) {
            // 403: closed by an admin, only an admin can open it again
            const closedByAdmin = axios.isAxiosError(err) && err.response?.status === 403;
            setError(closedByAdmin ? 'accountClosedByAdmin' : 'somethingWentWrong');
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-400 flex items-center justify-center p-6">
            <div className="bg-white rounded-2xl shadow-md p-6 max-w-md flex flex-col gap-4 text-center">
                <h1 className="text-xl font-bold text-slate-800">{t('accountDeactivatedTitle')}</h1>
                <p className="text-sm text-slate-600">{t('accountDeactivatedMessage')}</p>
                {error && (
                    <p className="text-sm text-red-600" role="alert">{t(error)}</p>
                )}
                <div className="flex flex-wrap gap-3 justify-center">
                    <Button disabled={submitting} onClick={handleReactivate}>
                        {submitting ? t('loading') : t('activate')}
                    </Button>
                    <Link to="/contact">
                        <Button variant="outline">{t('contact')}</Button>
                    </Link>
                    <Button variant="outline" onClick={logout}>{t('logout')}</Button>
                </div>

                {/* apart from the buttons above, so it is not pressed by mistake instead of "activate" */}
                <Link to={DELETE_ACCOUNT_PATH} className="text-xs text-red-500 hover:text-red-600 underline">
                    {t('deleteAccount')}
                </Link>

            </div>
        </div>
    );
};

export default DeactivatedAccountPage;