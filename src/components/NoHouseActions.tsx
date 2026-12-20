import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Mail, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Actions for a user with no house yet.
// Each button is exported on its own so a page can reuse a single one;
// NoHouseActions groups all three (same buttons the dashboard showed before).

export const CreateHouseButton = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <Button id="create-house-btn" onClick={() => navigate('/house/create')} className="w-full">
            <Home size={18} />
            {t('createHouse')}
        </Button>
    );
};

export const FindHouseButton = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <Button id="search-houses-btn" variant="outline" onClick={() => navigate('/houses/search')} className="w-full">
            <Search size={18} />
            {t('findAHouse')}
        </Button>
    );
};

export const ViewInvitationsButton = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <Button id="invitations-btn" variant="outline" onClick={() => navigate('/invitations')} className="w-full">
            <Mail size={18} />
            {t('viewInvitations')}
        </Button>
    );
};

const NoHouseActions = () => (
    <div className="flex flex-col gap-4 w-full">
        <CreateHouseButton />
        <FindHouseButton />
        <ViewInvitationsButton />
    </div>
);

// Neutral white card for pages: each page keeps its own background and title around it
export const NoHouseCard = () => {
    const { t } = useTranslation();
    return (
        <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md mx-auto flex flex-col items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800 text-center">{t('youAreNotInAHouseYet')}</h2>
            <p className="text-sm text-slate-500 text-center">{t('createANewHouseOrWaitForAnInvitation')}</p>
            <NoHouseActions />
        </div>
    );
};

export default NoHouseActions;