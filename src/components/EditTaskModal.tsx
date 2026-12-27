import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { updateTaskById } from '@/api/taskApi';
import { TaskCategory, TaskStatus } from '@/types/enums';
import { TaskUpdateSchema } from '@/types';
import type { Task } from '@/types';
import { Pencil } from 'lucide-react';
import FormField from '@/components/FormField';
import { useTranslation } from 'react-i18next';

type EditTaskForm = { taskName: string; taskCategory: string; taskStatus: string; dueDate: string };

interface EditTaskModalProps {
    task: Task;
    onTaskUpdated: (task: Task) => void;
}

const EditTaskModal = ({ task, onTaskUpdated }: EditTaskModalProps) => {
    const { t } = useTranslation();

    // dueDate comes from a datetime-local input as a raw string, so the form only checks that it is filled in
    const EditTaskFormSchema = TaskUpdateSchema(t).extend({
        dueDate: z.string().min(1, t('dueDateIsRequired')),
    });

    const [open, setOpen] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null); // i18n key: updating the task failed

    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<EditTaskForm>({
        resolver: zodResolver(EditTaskFormSchema) as never,
        defaultValues: {
            taskName: task.taskName,
            taskCategory: task.taskCategory,
            taskStatus: task.taskStatus,
            dueDate: task.dueDate?.slice(0, 16) ?? '', // "yyyy-MM-ddTHH:mm", the format datetime-local expects
        },
    });

    const onSubmit = async (data: EditTaskForm) => {
        setSubmitError(null); // clear a previous failure on a new attempt
        try {
            const updated = await updateTaskById(task.id, {
                taskName: data.taskName,
                taskCategory: data.taskCategory,
                taskStatus: data.taskStatus,
                dueDate: data.dueDate, // sent as typed: toISOString() would shift it to UTC
            });
            onTaskUpdated(updated);
            setOpen(false);
        } catch (err) {
            console.error('Could not update task', err);
            setSubmitError('somethingWentWrong'); // generic: no assumption about the backend status
        }
    };

    return (
        <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) setSubmitError(null); }}> {/* reopens clean */}
            <DialogTrigger asChild>
                <button className="text-indigo-400 hover:text-indigo-600">
                    <Pencil size={16} />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogDescription className="sr-only">{t('editTaskDetails')}</DialogDescription>
                <DialogHeader>
                    <DialogTitle>{t('editTask')}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">

                    <FormField label={t('taskName')} htmlFor="edit-task-name-input" error={errors.taskName?.message}>
                        <input
                            id="edit-task-name-input"
                            {...register('taskName')}
                            className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                    </FormField>

                    <FormField label={t('category')} htmlFor="edit-task-category-select" error={errors.taskCategory?.message}>
                        <select
                            id="edit-task-category-select"
                            {...register('taskCategory')}
                            className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        >
                            {Object.values(TaskCategory).map(c => (
                                <option key={c} value={c}>{t(c)}</option>
                            ))}
                        </select>
                    </FormField>

                    <FormField label="Status" htmlFor="edit-task-status-select" error={errors.taskStatus?.message}>
                        <select
                            id="edit-task-status-select"
                            {...register('taskStatus')}
                            className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        >
                            {Object.values(TaskStatus).map(s => (
                                <option key={s} value={s}>{t(s)}</option>
                            ))}
                        </select>
                    </FormField>

                    <FormField label={t('dueDate')} htmlFor="edit-task-duedate-input" error={errors.dueDate?.message}>
                        <input
                            id="edit-task-duedate-input"
                            type="datetime-local"
                            {...register('dueDate')}
                            className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                    </FormField>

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
            </DialogContent>
        </Dialog>
    );
};

export default EditTaskModal;