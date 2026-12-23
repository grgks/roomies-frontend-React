import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { createRating } from '@/api/ratingApi';
import { RatingCategory } from '@/types/enums';
import type { Roommate } from '@/types';
import { useTranslation } from 'react-i18next';
import axios from 'axios';

interface RateRoommateModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    roommate: Roommate;
    onRated?: () => void;
}

const CATEGORIES = Object.values(RatingCategory);

const RateRoommateModal = ({ open, onOpenChange, roommate, onRated }: RateRoommateModalProps) => {
    const { t } = useTranslation();
    const [scores, setScores] = useState<Record<string, number>>(
        Object.fromEntries(CATEGORIES.map(c => [c, 3]))
    );
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null); // i18n key: some categories were not saved

    const handleSubmit = async () => {
        setSubmitting(true);
        setSubmitError(null); // clear a previous failure on a new attempt
        // one request per category, each saved independently by the backend: allSettled shows every result
        const results = await Promise.allSettled(
            CATEGORIES.map(category =>
                createRating({
                    toRoommateId: roommate.id,
                    category,
                    score: scores[category],
                })
            )
        );
        setSubmitting(false);

        // done = saved now, or 409 = already saved for this category (RatingServiceImpl: duplicate check per category)
        const allDone = results.every(r =>
            r.status === 'fulfilled' ||
            (axios.isAxiosError(r.reason) && r.reason.response?.status === 409)
        );

        if (allDone) {
            onRated?.();
            onOpenChange(false);
        } else {
            // some category failed: keep the modal open; a retry re-sends all, the saved ones just answer 409
            console.error('Could not submit all ratings', results.filter(r => r.status === 'rejected'));
            setSubmitError('couldNotSubmitRatings');
        }
    };

    return (
        //a closed modal reopens clean, same as InquiryModal
        <Dialog open={open} onOpenChange={o => { if (!o) setSubmitError(null); onOpenChange(o); }}>
            <DialogTrigger asChild>
                <span className="hidden" />
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {t('rate')} {roommate.firstname} {roommate.lastname}
                    </DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 mt-2">
                    {CATEGORIES.map(category => (
                        <div key={category} className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">{t(category)}</span>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map(n => (
                                    <button
                                        key={n}
                                        onClick={() => setScores(prev => ({ ...prev, [category]: n }))}
                                        className={`w-8 h-8 rounded-full text-sm font-medium border transition ${
                                            scores[category] === n
                                                ? 'bg-indigo-600 text-white border-indigo-600'
                                                : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'
                                        }`}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}

                    {/* some categories failed: the modal stays open, pressing again sends only what is missing (saved ones answer 409) */}
                    {submitError && (
                        <p className="text-sm text-red-600" role="alert">{t(submitError)}</p>
                    )}

                    <Button
                        disabled={submitting}
                        onClick={handleSubmit}
                        className="mt-2"
                    >
                        {submitting ? t('submitting') : t('submitRatings')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default RateRoommateModal;