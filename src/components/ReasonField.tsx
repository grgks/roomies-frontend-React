import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import FormField from '@/components/FormField';

interface ReasonFieldProps {
    value: string;
    onChange: (reason: string) => void;
}

// why an admin did something that involves money. Stored permanently in the backend's admin_action_log
const ReasonField = ({ value, onChange }: ReasonFieldProps) => {
    const { t } = useTranslation();
    const id = useId(); // many of these can be on the same page

    return (
        <FormField label={t('reason')} htmlFor={id}>
            <textarea
                id={id}
                value={value}
                onChange={e => onChange(e.target.value)}
                maxLength={255} // same as the backend
                rows={2}
                className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <p className="text-xs text-slate-500">{t('reasonHint')}</p>
        </FormField>
    );
};

export default ReasonField;