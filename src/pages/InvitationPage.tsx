import Layout from '@/components/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import InquiriesTab from '@/components/InquiriesTab';
import InvitationsTab from '@/components/InvitationsTab';
import { useTranslation } from 'react-i18next';
import usePageTitle from '@/hooks/usePageTitle';

const InvitationsPage = () => {
    const { t } = useTranslation();
    usePageTitle(t('invitations'));

    return (
        <Layout>
            <div className="bg-slate-300 min-h-screen p-6 pb-16">
                <div className="max-w-5xl mx-auto flex flex-col gap-6">
                    <Tabs defaultValue="inquiries">
                        <TabsList>
                            <TabsTrigger value="inquiries">{t('conversations')}</TabsTrigger>
                            <TabsTrigger value="invitations">{t('invitations')}</TabsTrigger>
                        </TabsList>
                        <TabsContent value="inquiries" className="flex flex-col gap-6 mt-4">
                            <InquiriesTab />
                        </TabsContent>
                        <TabsContent value="invitations" className="flex flex-col gap-6 mt-4">
                            <InvitationsTab />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </Layout>
    );
};

export default InvitationsPage;