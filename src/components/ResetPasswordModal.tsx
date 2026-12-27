import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { resetUserPassword } from '@/api/userAdminApi';
import { AdminPasswordResetSchema } from '@/types';
import type { AdminPasswordReset } from '@/types';
import { Key, Eye, EyeOff } from 'lucide-react';
import FormField from '@/components/FormField';
import { useTranslation } from 'react-i18next';

interface ResetPasswordModalProps {
    userId: number;
    disabled?: boolean;
}

const ResetPasswordModal = ({ userId, disabled }: ResetPasswordModalProps) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [success, setSuccess] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null); // i18n key: resetting the password failed

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AdminPasswordReset>({
        resolver: zodResolver(AdminPasswordResetSchema(t)) as never,
    });

    const onSubmit = async (data: AdminPasswordReset) => {
        setSubmitError(null); // clear a previous failure on a new attempt
        try {
            await resetUserPassword(userId, data.newPassword);
            setSuccess(true);
            reset();
        } catch (err) {
            // status only: the axios error also carries the request body, which contains the new password
            console.error('Could not reset password', axios.isAxiosError(err) ? err.response?.status : undefined);
            setSubmitError('somethingWentWrong'); // generic: no assumption about the backend status
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => {
            setOpen(o);
            if (!o) { setSuccess(false); setSubmitError(null); reset(); }
        }}>
            <DialogTrigger asChild>
                <button
                    disabled={disabled}
                    title={disabled ? t('onlySuperAdminCanDoThis') : t('resetPassword')}
                    className="text-amber-500 hover:text-amber-700 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    <Key size={16} />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogDescription className="sr-only">{t('resetPasswordDetails')}</DialogDescription>
                <DialogHeader>
                    <DialogTitle>{t('resetPassword')}</DialogTitle>
                </DialogHeader>
                {success ? (
                    <p className="text-sm text-green-600 mt-2">{t('passwordResetSuccessfully')}</p>
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3 mt-2">

                        <FormField label={t('newPassword')} htmlFor="reset-password-input" error={errors.newPassword?.message}>
                            <div className="relative">
                                <input
                                    id="reset-password-input"
                                    type={showPassword ? 'text' : 'password'}
                                    //browser avoid to do autofill with current password.
                                    //stops Lighthouse/browser warning, recommended from MDN, Chromium, OWASP, security scanners
                                    autoComplete="new-password"
                                    {...register('newPassword')}
                                    className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-400"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(p => !p)}
                                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>
                        </FormField>

                        {/* failed: the modal stays open with everything the user typed, so they can retry */}
                        {submitError && (
                            <p className="text-sm text-red-600" role="alert">{t(submitError)}</p>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-amber-500 hover:bg-amber-600 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
                        >
                            {isSubmitting ? t('saving') : t('resetPassword')}
                        </button>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ResetPasswordModal;