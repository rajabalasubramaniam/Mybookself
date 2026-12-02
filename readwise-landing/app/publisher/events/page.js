"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";

const blank = { title: "", description: "", event_type: "book_launch", start_date: "", location: "", is_virtual: false, event_url: "" };

export default function PublisherEvents() {
  const supabase = createClient();
  const [list, setList] = useState([]);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("events").select("*").eq("created_by", user.id).order("start_date", { ascending: false });
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg("");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("events").insert({ ...f, start_date: new Date(f.start_date).toISOString(), event_url: f.event_url || null, created_by: user.id, is_published: false });
    setBusy(false);
    if (error) setMsg("Could not submit: " + error.message);
    else { setMsg("Submitted. It goes live after the MyBookSelf team approves it."); setF(blank); load(); }
  };
  const remove = async (id) => { await supabase.from("events").delete().eq("id", id); load(); };
  const input = "w-full border border-peach-200 rounded-lg px-3 py-2 bg-white";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-5">Events</h1>
      <PublisherNav active="/publisher/events" />
      <form onSubmit={submit} className="bg-white rounded-2xl border border-peach-200 p-5 space-y-3 mb-8">
        <h2 className="font-display text-xl text-forest-900">Submit an event</h2>
        <input required placeholder="Event title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={input} />
        <textarea rows="3" placeholder="What is happening?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={input} />
        <div className="grid sm:grid-cols-2 gap-3">
          <select value={f.event_type} onChange={(e) => setF({ ...f, event_type: e.target.value })} className={input}>
            <option value="book_launch">Book launch</option><option value="reading">Reading</option><option value="meetup">Meetup</option><option value="fair">Book fair</option>
          </select>
          <input required type="datetime-local" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} className={input} />
        </div>
        <input placeholder="Place (city, venue)" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className={input} />
        <label className="flex items-center gap-2 text-sm text-forest-800"><input type="checkbox" checked={f.is_virtual} onChange={(e) => setF({ ...f, is_virtual: e.target.checked })} /> This is an online event</label>
        <input type="url" placeholder="Link for details or joining (optional)" value={f.event_url} onChange={(e) => setF({ ...f, event_url: e.target.value })} className={input} />
        {msg && <p className="text-sm text-forest-700">{msg}</p>}
        <button disabled={busy} className="bg-forest-900 text-peach-50 px-5 py-2.5 rounded-lg disabled:opacity-50">{busy ? "Submitting..." : "Submit for approval"}</button>
      </form>
      <h2 className="font-display text-2xl text-forest-900 mb-3">Your events</h2>
      {list.length === 0 ? <p className="text-forest-600">None yet.</p> : (
        <div className="space-y-2">
          {list.map((e) => (
            <div key={e.id} className="bg-white rounded-xl border border-peach-200 p-3 flex justify-between items-center gap-3">
              <div><p className="font-medium text-forest-900">{e.title}</p><p className="text-xs text-forest-600">{new Date(e.start_date).toLocaleDateString("en-IN")}</p></div>
              <div className="flex items-center gap-3 text-sm">
                <span className={e.is_published ? "text-forest-600" : "text-gold-700"}>{e.is_published ? "Live" : "Waiting for approval"}</span>
                {!e.is_published && <button onClick={() => remove(e.id)} className="text-gray-500 underline">Delete</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
