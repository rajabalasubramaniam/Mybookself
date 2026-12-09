"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";
import ReviewInbox from "../../../components/ReviewInbox";

export default function PublisherReviews() {
  const supabase = createClient();
  const [isbns, setIsbns] = useState(null);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data } = await supabase.from("publisher_titles").select("isbn").eq("publisher_id", user.id);
      setIsbns([...new Set((data || []).map((x) => x.isbn).filter(Boolean))]);
    })();
  }, []);
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-5">Reviews</h1>
      <PublisherNav active="/publisher/reviews" />
      <p className="text-forest-700 mb-4">Reviews on titles in your catalogue that have an ISBN. Your replies are public, under the review.</p>
      {isbns ? <ReviewInbox isbns={isbns} /> : <p>Loading...</p>}
    </div>
  );
}
