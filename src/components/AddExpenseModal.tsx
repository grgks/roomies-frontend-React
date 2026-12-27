import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus } from 'lucide-react';
import { createExpense } from '@/api/expenseApi';
import { type Expense, ExpenseInsertSchema } from '@/types';
import type { ExpenseInsert } from '@/types'
import FormField from '@/components/FormField';
import {useTranslation} from "react-i18next";



type AddExpenseForm = Omit<ExpenseInsert, 'houseId'>;

interface AddExpenseModalProps {
    houseId: number;
    onExpenseAdded: (expense: Expense) => void;
}


const AddExpenseModal = ({ houseId, onExpenseAdded }: AddExpenseModalProps) => {
    const [open, setOpen] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null); // i18n key: creating the expense failed
    const { t } = useTranslation();

    const AddExpenseSchema = ExpenseInsertSchema(t).omit({ houseId: true });

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AddExpenseForm>({
        resolver: zodResolver(AddExpenseSchema) as never,
    });

    const onSubmit = async (data: AddExpenseForm) => {
        setSubmitError(null); // clear a previous failure on a new attempt
        try {
            const expense = await createExpense({
                description: data.description,
                amount: data.amount,
                houseId,
                dueDate: data.dueDate || undefined,
            });
            onExpenseAdded(expense);
            reset();
            setOpen(false);
        } catch (err) {
            console.error('Could not create expense', err);
            setSubmitError('somethingWentWrong'); // generic: no assumption about the backend status
        }
    };

    return (
        <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) setSubmitError(null); }}> {/* reopens clean */}
            <DialogTrigger asChild>
                <button
                    id="add-expense-btn"
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
                >
                    <Plus size={18} />
                    {t('addExpense')}
                </button>
            </DialogTrigger>
            <DialogContent id="add-expense-modal">
                <DialogDescription className="sr-only">{t('addExpense')}</DialogDescription>
                <DialogHeader>
                    <DialogTitle>{t('addExpense')}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">

                    <FormField label={t('description')} htmlFor="expense-description-input" error={errors.description?.message}>
                        <input
                            id="expense-description-input"
                            {...register('description')}
                            placeholder={t('waterBill')}
                            className="w-full border rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                    </FormField>

                    <FormField label={`${t('amount')} (€)`} htmlFor="expense-amount-input" error={errors.amount?.message}>
                        <input
                            id="expense-amount-input"
                            {...register('amount', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            className="w-full border rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                    </FormField>

                    <FormField label={`${t('dueDate')} (${t('optional')})`} htmlFor="expense-duedate-input">
                        <input
                            id="expense-duedate-input"
                            {...register('dueDate')}
                            type="date"
                            className="w-full border rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                    </FormField>

                    {/* failed: the modal stays open with everything the user typed, so they can retry */}
                    {submitError && (
                        <p className="text-sm text-red-600" role="alert">{t(submitError)}</p>
                    )}

                    <button
                        id="expense-submit-btn"
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50"
                    >
                        {isSubmitting ? t('saving') : t('addExpense')}
                    </button>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default AddExpenseModal;