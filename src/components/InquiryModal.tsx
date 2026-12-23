import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import FormField from '@/components/FormField';
import { createInquiry } from '@/api/inquiryApi';
import { InquiryMessageInsertSchema, type InquiryMessageInsert } from '@/types';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

interface InquiryModalProps {
    houseId: number;
    recipientId: number;
    disabled?: boolean;
}

const InquiryModal = ({ houseId, recipientId, disabled }: InquiryModalProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
        useForm<InquiryMessageInsert>({
            resolver: zodResolver(InquiryMessageInsertSchema(t)),
        });

    const onSubmit = async (data: InquiryMessageInsert) => {
        setServerError(null);
        try {
            // idempotent: returns the existing conversation if one is ongoing
            const inquiry = await createInquiry({ houseId, recipientId, content: data.content });
            reset();
            setOpen(false);
            void navigate(`/inquiries/${inquiry.id}`);
        } catch (error) {
            // same status check as InquiryChatPage / AdminDashboardPage; i18n keys, translated at render
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            if (status === 409) setServerError('inquiryCooldown');
            // 403 covers several backend rules (hidden house, already a member...): one honest message
            else if (status === 403) setServerError('inquiryNotAllowed');
            else setServerError('somethingWentWrong');
        }
    };

    return (
        <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) setServerError(null); }}>
            <DialogTrigger asChild>
                {/* stopPropagation: the trigger sits inside a clickable table row */}
                <Button size="sm" disabled={disabled} onClick={e => e.stopPropagation()}>
                    {t('interested')}
                </Button>
            </DialogTrigger>
            {/* React events bubble through portals: without this, clicks in the modal toggle the row */}
            <DialogContent onClick={e => e.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle>{t('sendInquiry')}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
                    <FormField label={t('message')} htmlFor="inquiry-content-input" error={errors.content?.message}>
                        <textarea
                            id="inquiry-content-input"
                            {...register('content')}
                            rows={4}
                            maxLength={3000}
                            placeholder={t('inquiryPlaceholder')}
                            className="w-full border rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                        />
                    </FormField>

                    {serverError && <p className="text-sm text-red-500" role="alert">{t(serverError)}</p>}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
                    >
                        {isSubmitting ? t('sending') : t('send')}
                    </button>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default InquiryModal;