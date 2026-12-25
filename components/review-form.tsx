"use client";

import { useState } from "react";
import { btnAccent, field, Note } from "./ui";

export function ReviewForm({
  title,
  onSubmit,
}: {
  title: string;
  onSubmit: (rating: number, text: string) => Promise<string>;
}) {
  const [rating, setRating] = useState("5");
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);

  return (
    <form
      className="mt-3 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit(Number(rating), text).then((message) => setNote(message));
      }}
    >
      <p className="text-sm font-semibold">{title}</p>
      <select className={field} value={rating} aria-label={title} onChange={(input) => setRating(input.target.value)}>
        <option value="5">5 ★ Excellent</option>
        <option value="4">4 ★ Good</option>
        <option value="3">3 ★ Okay</option>
        <option value="2">2 ★ Poor</option>
        <option value="1">1 ★ Bad</option>
      </select>
      <textarea className={`${field} min-h-16`} placeholder="What should the next person know?" value={text} onChange={(input) => setText(input.target.value)} />
      <button type="submit" className={`${btnAccent} w-fit`}>
        Submit review
      </button>
      <Note>{note}</Note>
    </form>
  );
}
