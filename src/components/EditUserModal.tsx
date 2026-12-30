import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { updateUser } from '@/api/userAdminApi';
import { UserAdminUpdateSchema} from '@/types';
import type { User , UserAdminUpdate} from '@/types';
import { Pencil } from 'lucide-react';
import FormField from '@/components/FormField';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

interface EditUserModalProps {
    user: User;
    onUserUpdated: (user: User) => void;
    disabled?: boolean;
    disabledTitle?: string;
}

const EditUserModal = ({ user, onUserUpdated, disabled, disabledTitle }: EditUserModalProps) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null); // i18n key: updating the user failed
    const [success, setSuccess] = useState(false);
    const [pendingData, setPendingData] = useState<UserAdminUpdate | null>(null);

    const currentValues: UserAdminUpdate = {
        id: user.id,
        keycloakId: user.keycloakId,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isActive: user.isActive,
    };

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<UserAdminUpdate>({
        resolver: zodResolver(UserAdminUpdateSchema(t)) as never,
        defaultValues: currentValues,
    });

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (isOpen) {
            // defaultValues are read only once: without this, a user deactivated from the table
            // would be activated again by saving the old "active" value of the form
            reset(currentValues);
        } else {
            setSubmitError(null);
            setSuccess(false);
            setPendingData(null);
        }
    };

    const performUpdate = async (data: UserAdminUpdate) => {
        setSubmitError(null); // clear a previous failure on a new attempt
        try {
            const updated = await updateUser(user.id, data);
            onUserUpdated(updated);
            setSuccess(true); // the modal stays open to show the confirmation
            setPendingData(null);
        } catch (err) {
            console.error('Could not update user', err);
            setSubmitError('somethingWentWrong'); // generic: no assumption about the backend status
        }
    };

    const onSubmit = async (data: UserAdminUpdate) => {
        // Email is also the Keycloak login username. warn before changing it
        if (data.email !== user.email) {
            setPendingData(data);
            return;
        }
        await performUpdate(data);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <button
                    disabled={disabled}
                    title={disabled ? disabledTitle : t('edit')}
                    className="text-indigo-400 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    <Pencil size={16} />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogDescription className="sr-only">{t('editUserDetails')}</DialogDescription>
                <DialogHeader>
                    <DialogTitle>{t('editUser')}</DialogTitle>
                </DialogHeader>

                {success ? (
                    <p className="text-sm text-green-600 mt-2" role="status">{t('savedSuccessfully')}</p>
                ) : pendingData ? (
                    <div className="flex flex-col gap-4 mt-2">
                        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                            {t('emailChangeWarning')}
                        </p>
                        {submitError && (
                            <p className="text-sm text-red-600" role="alert">{t(submitError)}</p>
                        )}
                        <div className="flex gap-2 justify-end">
                            <Button variant="outline" onClick={() => { setPendingData(null); setSubmitError(null); }}>
                                {t('cancel')}
                            </Button>
                            <Button variant="destructive" onClick={() => performUpdate(pendingData)}>
                                {t('confirmEmailChange')}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">

                        <FormField label={t('email')} htmlFor="edit-user-email-input" error={errors.email?.message}>
                            <input
                                id="edit-user-email-input"
                                {...register('email')}
                                className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                            />
                        </FormField>

                        <FormField label={t('phoneNumber')} htmlFor="edit-user-phone-input" error={errors.phoneNumber?.message}>
                            <input
                                id="edit-user-phone-input"
                                {...register('phoneNumber')}
                                className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                            />
                        </FormField>

                        <div className="flex items-center justify-between">
                            <label htmlFor="edit-user-active-checkbox" className="text-sm text-slate-600">{t('active')}</label>
                            <input
                                id="edit-user-active-checkbox"
                                type="checkbox"
                                {...register('isActive')}
                                className="w-4 h-4"
                            />
                        </div>

                        {/* failed: the modal stays open with everything the user typed, so they can retry */}
                        {submitError && (
                            <p className="text-sm text-red-600" role="alert">{t(submitError)}</p>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
                        >
                            {isSubmitting ? t('saving') : t('saveChanges')}
                        </button>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default EditUserModal;