"use client";

import type { MarketEvent } from "@/lib/types";
import { useMarket } from "@/components/market-provider";
import React, { useMemo, useState } from "react";
import { CameraIcon, ChatBubbleIcon, CheckCircleIcon, StarIcon } from "./icons";

export type CommunityReview = {
  id: string;
  author: string;
  role: "Visitor" | "Stall Owner" | "Host";
  rating: number;
  date: string;
  comment: string;
  likes: number;
};

const INITIAL_REVIEWS: CommunityReview[] = [
  {
    id: "rev-1",
    author: "Ananya Deshmukh",
    role: "Visitor",
    rating: 5,
    date: "Last Saturday",
    comment:
      "The vibe was unbeatable! Picked up handmade scented soy candles and authentic Kaju Katli. Live acoustic music in the evening created such a cozy atmosphere. Free entry with the digital QR code was so fast.",
    likes: 34,
  },
  {
    id: "rev-2",
    author: "Sameer Kulkarni (Thread & Loom)",
    role: "Stall Owner",
    rating: 5,
    date: "2 weeks ago",
    comment:
      "Best weekend turnover we've had this quarter. Footfall stayed strong from 2 PM till 8:30 PM. The organizer provided two lights and power for our POS terminal. Rebooked our stall for next Sunday immediately!",
    likes: 48,
  },
  {
    id: "rev-3",
    author: "Pooja & Vikram Mehta",
    role: "Visitor",
    rating: 5,
    date: "3 weeks ago",
    comment:
      "Great family evening! Ample open space, pet-friendly lawn, and very clean food stalls. The sourdough pizzas and iced teas were incredible.",
    likes: 19,
  },
];

const PAST_PHOTOS = [
  {
    url: "/media/flea-night-market.jpg",
    caption: "Fairy light evening market & acoustic stage",
  },
  {
    url: "/media/flea-saturday-pottery.jpg",
    caption: "Artisan ceramics & pottery corner",
  },
  {
    url: "/media/flea-mall-courtyard.jpg",
    caption: "Weekend afternoon courtyard shoppers",
  },
  {
    url: "/media/flea-decor-lanterns.jpg",
    caption: "Festive brass lanterns & home decor",
  },
];

export function CommunityReviewsWall({ event }: { event: MarketEvent }) {
  const { state, addReview } = useMarket();
  const [localReviews, setLocalReviews] = useState<CommunityReview[]>(INITIAL_REVIEWS);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState<"Visitor" | "Stall Owner">("Visitor");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [formSubmitted, setFormSubmitted] = useState(false);

  const reviews = useMemo(() => {
    const persisted = (state.reviews ?? [])
      .filter((r) => r.kind === "host" && r.hostId === event.host.id)
      .map((r) => ({
        id: r.id,
        author: r.userName,
        role: "Visitor" as const,
        rating: r.rating,
        date: new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        comment: r.text,
        likes: 0,
      }));
    return [...persisted, ...localReviews];
  }, [state.reviews, event.host.id, localReviews]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;

    const res = await addReview({
      kind: "host",
      hostId: event.host.id,
      rating,
      text: comment.trim(),
    });

    if (!res.ok) {
      const newRev: CommunityReview = {
        id: `rev-${Date.now()}`,
        author: authorName,
        role: authorRole,
        rating,
        date: "Just now",
        comment,
        likes: 1,
      };
      setLocalReviews([newRev, ...localReviews]);
    }
    setFormSubmitted(true);
    setTimeout(() => {
      setShowReviewForm(false);
      setFormSubmitted(false);
      setAuthorName("");
      setComment("");
    }, 1500);
  };

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs space-y-8">
      {/* 1. Header & Star Score */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <ChatBubbleIcon className="w-5 h-5 text-[#E23744]" />
            <h2 className="text-2xl font-black text-zinc-950 tracking-tight">
              Community Reviews &amp; Highlights
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Ratings from verified shoppers and boutique stall owners from recent editions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-2xl">
            <StarIcon className="w-5 h-5 text-amber-500" />
            <span className="text-xl font-black text-amber-950">4.8</span>
            <span className="text-xs text-amber-700 font-semibold">/ 5.0 (140+ Reviews)</span>
          </div>

          <button
            type="button"
            onClick={() => setShowReviewForm(!showReviewForm)}
            className="px-4 py-2 bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
          >
            {showReviewForm ? "Cancel" : "Write a Review"}
          </button>
        </div>
      </div>

      {/* 2. Write Review Form */}
      {showReviewForm && (
        <form
          onSubmit={handleAddReview}
          className="p-5 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs space-y-3"
        >
          <h4 className="font-bold text-sm text-zinc-900">Share Your Experience</h4>

          {formSubmitted ? (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl font-bold flex items-center gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
              <span>Review submitted! Thank you for supporting local Pune markets.</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-zinc-700">Your Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="cursor-pointer"
                    >
                      <StarIcon
                        className={`w-5 h-5 transition ${
                          star <= rating ? "text-amber-400" : "text-zinc-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">Your Name *</label>
                  <input
                    required
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Priya Joshi"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">I Attended As</label>
                  <select
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                  >
                    <option value="Visitor">Visitor / Shopper</option>
                    <option value="Stall Owner">Stall Owner / Exhibitor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 mb-1">Your Feedback *</label>
                <textarea
                  required
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell others about stall selections, crowd vibe, food quality, or sales..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#E23744] text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Publish Review
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {/* 3. Reviews Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50/40 hover:bg-white hover:border-zinc-300 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <StarIcon key={i} className="w-3.5 h-3.5" />
                  ))}
                </div>
                <span className="text-[10px] text-zinc-400 font-medium">{rev.date}</span>
              </div>

              <p className="text-xs text-zinc-700 leading-relaxed mb-3">"{rev.comment}"</p>
            </div>

            <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-900">{rev.author}</p>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                  {rev.role}
                </span>
              </div>
              <span className="text-[10px] text-zinc-400 font-medium">❤️ {rev.likes}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Past Edition Photo Wall */}
      <div className="pt-4 border-t border-zinc-100">
        <div className="flex items-center gap-2 mb-3">
          <CameraIcon className="w-4 h-4 text-[#E23744]" />
          <h3 className="font-bold text-sm text-zinc-900">
            Moments from Recent Flea Editions
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PAST_PHOTOS.map((photo, i) => (
            <div
              key={i}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-zinc-900 shadow-2xs"
            >
              <img
                src={photo.url}
                alt={photo.caption}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105 brightness-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex items-end">
                <p className="text-[10px] text-white font-medium leading-tight line-clamp-2">
                  {photo.caption}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
