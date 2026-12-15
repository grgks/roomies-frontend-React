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
                        {/* forceMount: both tabs mount once and keep their data, so switching is instant (no refetch, no spinner).
                            Radix doesn't hide a force-mounted inactive tab, so we hide it via its data-state */}
                        <TabsContent value="inquiries" forceMount className="flex flex-col gap-6 mt-4 data-[state=inactive]:hidden">
                            <InquiriesTab />
                        </TabsContent>
                        <TabsContent value="invitations" forceMount className="flex flex-col gap-6 mt-4 data-[state=inactive]:hidden">
                            <InvitationsTab />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </Layout>
    );
};

export default InvitationsPage;