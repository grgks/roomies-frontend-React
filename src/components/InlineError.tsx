import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type InlineErrorProps = {
    message: string;          // already translated by the caller
    onRetry?: () => void;     // optional: shows a "Retry" button
};

const InlineError = ({ message, onRetry }: InlineErrorProps) => {
    const { t } = useTranslation();

    return (
        <div role="alert" className="flex items-center gap-2 text-sm text-red-600"> {/* role=alert: announced by screen readers */}
            <AlertCircle size={16} className="shrink-0" />
            <span>{message}</span>
            {onRetry && (
                <button type="button" onClick={onRetry} className="underline hover:text-red-800">
                    {t('tryAgain')}
                </button>
            )}
        </div>
    );
};

export default InlineError;