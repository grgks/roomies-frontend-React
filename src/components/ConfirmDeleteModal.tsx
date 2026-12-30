import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ReasonField from '@/components/ReasonField';

interface ConfirmDeleteModalProps {
    onConfirm: (reason: string) => Promise<void>; // reason is empty unless requireReason is set
    triggerIcon?: ReactNode;
    title: string;
    message: string;
    disabled?: boolean;
    disabledTitle?: string;
    requireReason?: boolean;
    confirmLabel?: string; // for actions that are not a delete, e.g. deactivate
}

const ConfirmDeleteModal = ({ onConfirm, triggerIcon, title, message, disabled, disabledTitle, requireReason, confirmLabel }: ConfirmDeleteModalProps) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null); // i18n key: the delete failed
    const [reason, setReason] = useState('');

    // every way of closing goes through here, so the modal always reopens clean
    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (!isOpen) {
            setError(null);
            setReason('');
        }
    };

    // shared by every delete in the app: one place handles the failure for all of them
    const handleConfirm = async () => {
        setSubmitting(true);
        setError(null); // clear a previous failure on a new attempt
        try {
            await onConfirm(reason.trim());
            handleOpenChange(false);
        } catch (err) {
            // onConfirm removes the item from its list only after the API call succeeds, so nothing changed
            console.error('Delete failed', err);
            setError('somethingWentWrong');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <button
                    disabled={disabled}
                    title={disabled ? disabledTitle : title}
                    className="text-red-400 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                    {triggerIcon ?? <Trash2 size={16} />}
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 mt-2">
                    <DialogDescription className="text-sm text-slate-600">{message}</DialogDescription>
                    {requireReason && <ReasonField value={reason} onChange={setReason} />}
                    {/* delete failed: the modal stays open, nothing was removed from the list, the user can retry or cancel */}
                    {error && (
                        <p className="text-sm text-red-600" role="alert">{t(error)}</p>
                    )}
                    <div className="flex gap-2 justify-end">
                        <Button variant="outline" onClick={() => handleOpenChange(false)}>
                            {t('cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={submitting || (requireReason && !reason.trim())}
                            onClick={handleConfirm}
                        >
                            {submitting ? t(confirmLabel ? 'loading' : 'deleting') : confirmLabel ?? t('confirmDelete')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ConfirmDeleteModal;