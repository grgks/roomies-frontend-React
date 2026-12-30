import { Info } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Expense, ExpenseSplit, Roommate } from '@/types';
import { getRoommateName } from "@/services/expenseService.ts";
import { getSplitsByExpense, markExpenseSplitAsUnpaid } from "@/api/expenseApi.ts";
import useAuth from "@/hooks/useAuth.ts";
import {useTranslation} from "react-i18next";

interface ExpenseInfoModalProps {
    expense: Expense;
    paidByName: string;
    roommates: Roommate[];
}

const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString('el-GR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

const ExpenseInfoModal = ({ expense, paidByName, roommates = [] }: ExpenseInfoModalProps) => {

    const { t } = useTranslation();
    const { roommateId } = useAuth();
    const [splits, setSplits] = useState<ExpenseSplit[]>([]);
    const [confirmingId, setConfirmingId] = useState<number | null>(null); // split waiting for "are you sure"
    const [submitting, setSubmitting] = useState(false);
    const [reopenFailed, setReopenFailed] = useState(false);

    const handleOpen = async (open: boolean) => {
        setConfirmingId(null); // opens and closes clean
        setReopenFailed(false);
        if (open) {
            try {
                const data = await getSplitsByExpense(expense.id);
                setSplits(data);
            } catch {
                setSplits([]);
            }
        }
    };

    // only the one who paid the expense knows whether the money arrived; the backend checks the same rule
    const canReopen = (split: ExpenseSplit) =>
        expense.paidById === roommateId && split.roommateId !== roommateId && split.isPaid;

    const handleReopen = async (splitId: number) => {
        setSubmitting(true);
        setReopenFailed(false); // clear a previous failure on a new attempt
        try {
            const updated = await markExpenseSplitAsUnpaid(splitId);
            setSplits(prev => prev.map(s => s.id === splitId ? updated : s));
        } catch (err) {
            console.error('Could not reopen split', err);
            setReopenFailed(true);
        } finally {
            setSubmitting(false);
            setConfirmingId(null);
        }
    };

    return (
        <Dialog onOpenChange={handleOpen}>
            <DialogTrigger asChild>
                <button className="text-slate-400 hover:text-violet-500 transition">
                    <Info size={16} strokeWidth={2.75} />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('expenseDetails')}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3 mt-2 text-sm text-slate-700">
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('paidBy')}</span>
                        <span className="font-medium">{paidByName}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('createdAt')}</span>
                        <span className="font-medium">{formatDate(expense.createdAt)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('updatedAt')}</span>
                        <span className="font-medium">{formatDate(expense.updatedAt)}</span>
                    </div>
                    <div className="flex flex-col gap-1 mt-2">
                        <span className="text-slate-500 text-xs font-medium">{t('splits')}</span>
                        {splits.map(s => (
                            <div key={s.id} className="flex flex-col gap-1">
                                <div className="flex justify-between text-xs">
                                    <span>{t(getRoommateName(roommates, s.roommateId))}</span>
                                    <span className={s.isPaid ? 'text-green-600' : 'text-red-500'}>
                                        €{s.amount} {s.isPaid ? '✅' : '⏳'}
                                    </span>
                                </div>
                                {canReopen(s) && (
                                    confirmingId === s.id ? (
                                        <div className="flex justify-end items-center gap-3 text-xs">
                                            <span className="text-slate-600">{t('reopenSplitConfirm')}</span>
                                            <button
                                                disabled={submitting}
                                                onClick={() => handleReopen(s.id)}
                                                className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                                            >
                                                {t('yes')}
                                            </button>
                                            <button
                                                disabled={submitting}
                                                onClick={() => setConfirmingId(null)}
                                                className="text-slate-500 hover:text-slate-700 disabled:opacity-50"
                                            >
                                                {t('cancel')}
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setConfirmingId(s.id)}
                                            className="self-end text-xs text-red-500 hover:text-red-600 underline"
                                        >
                                            {t('notPaidToMe')}
                                        </button>
                                    )
                                )}
                            </div>
                        ))}
                        {reopenFailed && (
                            <p className="text-xs text-red-600" role="alert">{t('couldNotReopenSplit')}</p>
                        )}
                    </div>
                    {expense.dueDate && (
                        <div className="flex justify-between">
                            <span className="text-slate-500">{t('dueDate')}</span>
                            <span className="font-medium">{expense.dueDate}</span>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ExpenseInfoModal;