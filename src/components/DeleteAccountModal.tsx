import { useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog.tsx';
import { Button } from '@/components/ui/button.tsx';
import { deleteMePermanently } from '@/api/userApi.ts';
import { hasRecentLogin, loginAgain } from '@/services/keycloakService.ts';
import { ACCOUNT_DELETED_PATH, DELETE_ACCOUNT_PATH } from '@/utils/constants.ts';
import useAuth from '@/hooks/useAuth.ts';

/**
 * Permanent deletion of the user's own account. Mounted once in AppRouter and opened by ?deleteAccount=
 * - start: explains what is deleted. Old login: asks for a new one. Recent login: shows the delete button
 * - done: confirmation on the login page, after the account is gone
 * The URL only opens the modal, it never deletes anything by itself.
 */
const DeleteAccountModal = () => {
    const { t } = useTranslation();
    const { isAuthenticated, isDeactivated, isAdmin } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null); // i18n key, translated at render

    const step = searchParams.get('deleteAccount');
    const showStart = step === 'start' && ((isAuthenticated && !isAdmin) || isDeactivated); // the backend refuses admins
    const showDone = step === 'done' && !isAuthenticated;

    const close = () => {
        if (submitting) return; // the deletion is running and cannot be stopped
        setError(null);
        setSearchParams(params => {
            params.delete('deleteAccount');
            return params;
        }, { replace: true });
    };

    const handleDelete = async () => {
        // checked again on the click: the modal may have stayed open for a while
        if (!hasRecentLogin()) {
            loginAgain(DELETE_ACCOUNT_PATH);
            return;
        }
        setSubmitting(true);
        setError(null); // clear a previous failure on a new attempt
        try {
            await deleteMePermanently();
            // full reload: nothing of the deleted account stays in memory
            window.location.replace(ACCOUNT_DELETED_PATH);
        } catch (err) {
            console.error('Account deletion failed', err);
            const refused = axios.isAxiosError(err) && err.response?.status === 403;
            setError(refused ? 'deleteAccountRefused' : 'somethingWentWrong');
            setSubmitting(false);
        }
    };

    if (showDone) {
        return (
            <Dialog open onOpenChange={close}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('accountDeletedTitle')}</DialogTitle>
                    </DialogHeader>
                    <DialogDescription className="text-sm text-slate-600">{t('accountDeletedMessage')}</DialogDescription>
                    <div className="flex justify-end">
                        <Button variant="outline" onClick={close}>{t('close')}</Button>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    const recentLogin = hasRecentLogin();

    return (
        <Dialog open={showStart} onOpenChange={close}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('deleteAccount')}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3 text-sm text-slate-600">
                    <DialogDescription className="text-sm text-slate-600">{t('deleteAccountErased')}</DialogDescription>
                    <p>{t('deleteAccountKept')}</p>
                    <p>{t('deleteAccountDebts')}</p>
                    <p className="font-semibold text-red-600">{t('deleteAccountNoUndo')}</p>
                    {!recentLogin && <p>{t('deleteAccountLoginHint')}</p>}
                    {error && <p className="text-red-600" role="alert">{t(error)}</p>}
                    <div className="flex flex-wrap gap-2 justify-end">
                        <Button variant="outline" disabled={submitting} onClick={close}>{t('cancel')}</Button>
                        <Button variant="destructive" disabled={submitting} onClick={handleDelete}>
                            {submitting ? t('deleting') : t(recentLogin ? 'deletePermanently' : 'loginAgainToContinue')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DeleteAccountModal;