import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from '@/components/Layout';
import usePageTitle from '@/hooks/usePageTitle.ts';
import { APPLICATION_EMAIL, DELETE_ACCOUNT_PATH } from '@/utils/constants';

// Public page, the account deletion link that Google Play asks for. Only information:
// the deletion itself happens in DeleteAccountModal, after the login
const DeleteAccountPage = () => {
    const { t } = useTranslation();

    usePageTitle(t('deleteAccount'));

    return (
        <Layout>
            <div className="min-h-screen bg-slate-50 py-12 px-4">
                <div className="max-w-2xl mx-auto flex flex-col gap-8 text-sm text-slate-600 leading-relaxed">

                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">{t('deleteAccount')}</h1>
                        <p>{t('deleteAccountPageIntro')}</p>
                    </div>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">{t('deleteAccountHowTitle')}</h2>
                        <ol className="flex flex-col gap-1 list-decimal list-inside mb-4">
                            <li>{t('deleteAccountStepLogin')}</li>
                            <li>{t('deleteAccountStepConfirm')}</li>
                        </ol>
                        <Link
                            to={DELETE_ACCOUNT_PATH}
                            className="inline-block px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium transition"
                        >
                            {t('deleteAccount')}
                        </Link>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">{t('deleteAccountDataTitle')}</h2>
                        <ul className="flex flex-col gap-1 list-disc list-inside">
                            <li>{t('deleteAccountErased')}</li>
                            <li>{t('deleteAccountKept')}</li>
                            <li>{t('deleteAccountBackups')}</li>
                            <li>{t('deleteAccountDebts')}</li>
                            <li>{t('deleteAccountNoUndo')}</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">{t('deleteAccountNoAccessTitle')}</h2>
                        <p>{t('deleteAccountNoAccess')}</p>
                        <a href={`mailto:${APPLICATION_EMAIL}`} className="text-indigo-600 hover:underline">{APPLICATION_EMAIL}</a>
                    </section>

                </div>
            </div>
        </Layout>
    );
};

export default DeleteAccountPage;