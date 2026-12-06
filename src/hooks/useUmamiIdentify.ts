import { useEffect } from 'react';
import useAuth from './useAuth';

declare global {
    interface Window {
        umami?: {
            identify: (data: Record<string, string>) => void;
            track: (event: string, data?: Record<string, unknown>) => void;
        };
    }
}

export const useUmamiIdentify = () => {
    const { roommateId } = useAuth();

    useEffect(() => {
        if (roommateId && window.umami) {
            window.umami.identify({ id: String(roommateId) });
        }
    }, [roommateId]);
};