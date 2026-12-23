import Layout from "@/components/Layout";
import {Button} from "@/components/ui/button.tsx";
import {useNavigate} from "react-router-dom";
import {Fragment, useEffect, useState} from "react";
import PageTable from "@/components/PageTable.tsx";
import type {Rating} from "@/types";
import LoadSpinner from "@/components/LoadSpinner.tsx";
import useAuth from "@/hooks/useAuth.ts";
import {getAverageScoreForRoommateId, getMyRatings, getRatingsByRoommateId} from "@/api/ratingApi.ts";
import {useTranslation} from "react-i18next";
import usePageTitle from "@/hooks/usePageTitle.ts";


const RatingPage = () => {

    const { t } = useTranslation();
    const { roommateId } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [givenRatings, setGivenRatings] = useState<Rating[]>([]);
    const [receivedRatings, setReceivedRatings] = useState<Rating[]>([]);
    const [weightedOverall, setWeightedOverall] = useState<number | null>(null);

    usePageTitle(t('ratings'))

    useEffect(() => {
        const fetchData = async () => {
            // store i18n keys, translate at render: follows a language switch (same as ExpensesPage)
            if (!roommateId) {
                setError('couldNotLoadRatingsMakeSureYouAreRoommate');
                setLoading(false);
                return;
            }
            try {
                const [given, received, average] = await Promise.all([
                    getMyRatings(),
                    getRatingsByRoommateId(roommateId),
                    getAverageScoreForRoommateId(roommateId),
                ]);
                setGivenRatings(given);
                setReceivedRatings(received);
                setWeightedOverall(average);
            } catch {
                setError('couldNotLoadRatings');
            } finally {
                setLoading(false);
            }
        };
        void fetchData(); // catches its own errors (sets error state)
    }, [roommateId]);

    if (loading) {
        return (
            <Layout>
                {/* same background as the page: no colour flash while loading */}
                <div className="min-h-screen bg-teal-200 flex items-center justify-center">
                    <LoadSpinner />
                </div>
            </Layout>
        );
    }

    if (error) {
        return (
            <Layout>
                <div className="min-h-screen bg-teal-200 flex items-center justify-center">
                    <p className="text-slate-600 text-lg">{t(error)}</p>
                </div>
            </Layout>
        );
    }

    // same weighted score the rest of the app shows (from backend), not a plain frontend average
    const overallScore = receivedRatings.length > 0 && weightedOverall !== null
        ? weightedOverall.toFixed(1)
        : null;

    const uniqueRaters = new Set(receivedRatings.map(r => r.fromRoommateFullName)).size;


    const groupByRoommate = (ratings: Rating[], nameKey: 'fromRoommateFullName' | 'toRoommateFullName') => {
        const groups: Record<string, Rating[]> = {};
        ratings.forEach(r => {
            const name = r[nameKey];
            if (!groups[name]) groups[name] = [];
            groups[name].push(r);
        });
        return groups;
    };

    const scoreColor = (score: number) => {
        if (score >= 4) return "text-green-600";
        if (score >= 3) return "text-yellow-600";
        return "text-red-500";
    };

    return(
        <Layout>
            <div className="bg-teal-200 p-6 pb-16 min-h-screen">
                <div className="max-w-5xl mx-auto flex flex-col gap-6">
                    <h1 className="text-2xl font-bold text-slate-800">{t('ratings')}</h1>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                 <div className="flex flex-col gap-2">

                     {/* Overall */}
                     {overallScore && (
                         <div className="flex justify-between items-center bg-indigo-50 rounded-xl px-5 py-3 text-sm font-medium text-indigo-700">
                             <span>{t('overall')}</span>
                             {/* i18next plural: picks ratedByRoommates_one / _other from count */}
                             <span>{overallScore} ⭐ {t('ratedByRoommates', { count: uniqueRaters })}</span>
                         </div>
                     )}

                    {/* My Ratings */}
                    <PageTable
                        tableId="received-ratings-table"
                        title={t('myRatings')}
                        color="indigo"
                        columns={[t('from'), t('category'), t('score')]}
                        isEmpty={receivedRatings.length === 0}
                        emptyMessage={t('noRatingsYet')}
                        maxHeight="300px"

                    >
                        {Object.entries(groupByRoommate(receivedRatings, 'fromRoommateFullName')).map(([name, ratings]) => {
                            const avg = ratings.reduce((s, r) => s + r.score, 0) / ratings.length;
                            return (
                                <Fragment key={name}>
                                    <tr className="bg-indigo-50/50">
                                        <td className="px-5 py-2 font-semibold text-slate-700" colSpan={2}>{name}</td>
                                        <td className="px-5 py-2 font-semibold text-purple-700"> {t('avg')} {avg.toFixed(1)}</td>
                                    </tr>
                                    {ratings.map(rating => (
                                        <tr key={rating.id}>
                                            <td className="px-5 py-2"></td>
                                            <td className="px-5 py-2 text-slate-500">{t(rating.category)}</td>
                                            <td className={`px-5 py-2 font-medium ${scoreColor(rating.score)}`}>⭐ {rating.score}</td>
                                        </tr>
                                    ))}
                                </Fragment>
                            );
                        })}
                    </PageTable>
                </div>



                    {/* Given Ratings */}
                    <PageTable
                        tableId="given-ratings-table"
                        title={t('givenRatings')}
                        color="indigo"
                        columns={[t('to'), t('category'), t('score')]}
                        isEmpty={givenRatings.length === 0}
                        emptyMessage={t('noGivenRatingsYet')}
                        maxHeight="300px"

                    >
                        {Object.entries(groupByRoommate(givenRatings, 'toRoommateFullName')).map(([name, ratings]) => {
                            const avg = ratings.reduce((s, r) => s + r.score, 0) / ratings.length;
                            return (
                                <Fragment key={name}>
                                    <tr className="bg-indigo-50/50">
                                        <td className="px-5 py-2 font-semibold text-slate-700" colSpan={2}>{name}</td>
                                        <td className="px-5 py-2 font-semibold text-purple-700">{t('avg')} {avg.toFixed(1)}</td>
                                    </tr>
                                    {ratings.map(rating => (
                                        <tr key={rating.id}>
                                            <td className="px-5 py-2"></td>
                                            <td className="px-5 py-2 text-slate-500">{t(rating.category)}</td>
                                            <td className={`px-5 py-2 font-medium ${scoreColor(rating.score)}`}>⭐ {rating.score}</td>
                                        </tr>
                                    ))}
                                </Fragment>
                            );
                        })}
                    </PageTable>

                    </div>
                    <div className="flex justify-between">
                        <Button variant="outline" onClick={() => navigate('/dashboard')}>{t('back')}</Button>
                        <Button onClick={() => navigate('/roommates')}>{t('rateRoommates')}</Button>
                    </div>
                </div>
            </div>
        </Layout>
    );
};
export default RatingPage;