'use client';

import React, { useState, useEffect } from 'react';
import { Users, ThumbsUp, Star, Plus, AlertCircle } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';

interface ReportItem {
  id: string;
  trainNumber: string;
  trainName: string;
  user: string;
  type: string;
  crowdLevel: string;
  comment: string;
  rating: number;
  upvotes: number;
  createdAt: string;
}

interface ReviewItem {
  id: string;
  trainNumber: string;
  trainName: string;
  title: string;
  description: string;
  ratings: {
    cleanliness: number;
    comfort: number;
    food: number;
    safety: number;
    punctuality: number;
  };
  visibility: 'public' | 'anonymous';
  moderationStatus: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export default function CommunityPage() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Form State
  const [trainNumber, setTrainNumber] = useState('22436');
  const [reportType, setReportType] = useState('CROWD');
  const [crowdLevel, setCrowdLevel] = useState('Moderate');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewDescription, setReviewDescription] = useState('');
  const [reviewRatings, setReviewRatings] = useState({ cleanliness: 5, comfort: 5, food: 5, safety: 5, punctuality: 5 });
  const [reviewVisibility, setReviewVisibility] = useState<'public' | 'anonymous'>('anonymous');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    Promise.all([fetch('/api/community'), fetch('/api/reviews')])
      .then(async ([communityResponse, reviewResponse]) => {
        const [communityJson, reviewJson] = await Promise.all([communityResponse.json(), reviewResponse.json()]);
        if (communityJson.success) setReports(communityJson.data);
        if (reviewJson.success) setReviews(reviewJson.data);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    const res = await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trainNumber,
        trainName: `#${trainNumber} Express`,
        user: 'Passenger (You)',
        type: reportType,
        crowdLevel,
        comment,
        rating,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setReports((prev) => [json.data, ...prev]);
      setComment('');
      setIsModalOpen(false);
    }
  };

  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    const response = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trainNumber,
        trainName: `#${trainNumber} Express`,
        title: reviewTitle,
        description: reviewDescription,
        ratings: reviewRatings,
        isVerified: true,
        visibility: reviewVisibility,
        anonymized: reviewVisibility === 'anonymous',
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setReviewError(data.error || 'Unable to submit review');
      return;
    }

    setReviews((current) => [data.data, ...current]);
    setReviewSuccess('Review submitted for moderation.');
    setReviewTitle('');
    setReviewDescription('');
    setReviewRatings({ cleanliness: 5, comfort: 5, food: 5, safety: 5, punctuality: 5 });
    setReviewVisibility('anonymous');
    setIsReviewModalOpen(false);
  };

  return (
    <div className="space-y-6 py-6 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono font-black text-2xl text-white">
            <Users className="h-6 w-6 text-cyan-400" />
            <span>Passenger Crowdsourcing Hub</span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time passenger reports on coach crowd levels, cleanliness, catering, and platform updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsReviewModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-mono font-bold text-amber-300 hover:bg-amber-500/20"
          >
            <Star className="h-4 w-4" /> Write Review
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-mono font-bold text-slate-950 hover:bg-cyan-400 transition-all shadow-md"
          >
            <Plus className="h-4 w-4" /> Submit Live Report
          </button>
        </div>
      </div>

      {/* Reports Feed */}
      <div className="space-y-4">
        {reports.map((rep) => (
          <div key={rep.id} className="glass-panel rounded-3xl p-5 border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-xl border border-cyan-500/20">
                  #{rep.trainNumber}
                </span>
                <span className="font-bold text-white text-sm">{rep.trainName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={rep.crowdLevel === 'Packed' ? 'rose' : rep.crowdLevel === 'Heavy' ? 'amber' : 'emerald'}>
                  Crowd: {rep.crowdLevel}
                </Badge>
                <Badge variant="cyan">{rep.type}</Badge>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans">{rep.comment}</p>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-mono text-slate-400">
              <div className="flex items-center gap-2">
                <span>Reported by <strong>{rep.user}</strong></span>
                <span>•</span>
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="h-3.5 w-3.5 fill-current" /> {rep.rating}/5
                </span>
              </div>

              <div className="flex items-center gap-1 text-slate-400 hover:text-cyan-400 cursor-pointer">
                <ThumbsUp className="h-3.5 w-3.5 text-cyan-400" />
                <span>{rep.upvotes} Upvotes</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {reviewSuccess && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {reviewSuccess}
        </div>
      )}

      {reviews.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-sm font-bold text-slate-300">Passenger Reviews</h2>
          {reviews.map((review) => (
            <article key={review.id} className="glass-panel rounded-2xl border border-slate-800 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-cyan-400">#{review.trainNumber}</span>
                  <h3 className="mt-1 font-bold text-white">{review.title}</h3>
                </div>
                <Badge variant={review.moderationStatus === 'approved' ? 'emerald' : 'amber'}>
                  {review.moderationStatus}
                </Badge>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{review.description}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-400 sm:grid-cols-5">
                {Object.entries(review.ratings).map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-slate-800 bg-slate-950/50 px-2.5 py-2">
                    <span className="block capitalize">{key}</span>
                    <strong className="text-amber-400">{value}/5</strong>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] font-mono text-slate-500">
                {review.visibility === 'anonymous' ? 'Anonymous passenger' : 'Public passenger'}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl glass-panel border-slate-800 p-6 space-y-4">
            <h3 className="font-mono font-bold text-lg text-white">Submit Train Review</h3>
            {reviewError && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"><AlertCircle className="h-4 w-4" />{reviewError}</div>}
            <form onSubmit={submitReview} className="space-y-4 font-mono text-xs">
              <div className="space-y-1">
                <label className="text-slate-400">Train Number</label>
                <input type="text" value={trainNumber} maxLength={5} onChange={(event) => setTrainNumber(event.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500" />
              </div>
              <div className="space-y-1">
                <label className="text-slate-400">Review Title</label>
                <input type="text" value={reviewTitle} onChange={(event) => setReviewTitle(event.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500" />
              </div>
              <div className="space-y-1">
                <label className="text-slate-400">Experience</label>
                <textarea value={reviewDescription} onChange={(event) => setReviewDescription(event.target.value)} rows={3} className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['cleanliness', 'comfort', 'food', 'safety', 'punctuality'] as const).map((key) => (
                  <label key={key} className="space-y-1 text-slate-400">
                    <span className="capitalize">{key}</span>
                    <select value={reviewRatings[key]} onChange={(event) => setReviewRatings((current) => ({ ...current, [key]: Number(event.target.value) }))} className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white">
                      {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <label className="space-y-1 text-slate-400">
                <span>Review Privacy</span>
                <select value={reviewVisibility} onChange={(event) => setReviewVisibility(event.target.value as 'public' | 'anonymous')} className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white">
                  <option value="anonymous">Anonymous</option>
                  <option value="public">Public</option>
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsReviewModalOpen(false)} className="rounded-xl px-4 py-2 text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="rounded-xl bg-amber-400 px-4 py-2 font-bold text-slate-950 hover:bg-amber-300">Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Report Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl glass-panel border-slate-800 p-6 space-y-4">
            <h3 className="font-mono font-bold text-lg text-white">Submit Live Passenger Report</h3>

            <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
              <div className="space-y-1">
                <label className="text-slate-400">Train Number</label>
                <input
                  type="text"
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400">Category</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500"
                  >
                    <option value="CROWD">Crowd Level</option>
                    <option value="CLEANLINESS">Cleanliness</option>
                    <option value="FOOD">Food Quality</option>
                    <option value="SECURITY">Security</option>
                    <option value="PLATFORM">Platform Change</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400">Crowd Density</label>
                  <select
                    value={crowdLevel}
                    onChange={(e) => setCrowdLevel(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Heavy">Heavy</option>
                    <option value="Packed">Packed</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400">Passenger Observations</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="Share details on platform, coach cleanliness, or delay..."
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 p-2.5 text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-500 px-4 py-2 font-bold text-slate-950 hover:bg-cyan-400"
                >
                  Publish Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
