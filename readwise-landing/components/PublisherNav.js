import Link from "next/link";
const TABS = [["/publisher/dashboard", "Dashboard"], ["/publisher/inventory", "Catalogue"], ["/publisher/enquiries", "Enquiries"], ["/publisher/reviews", "Reviews"], ["/publisher/print", "Print on demand"], ["/publisher/upload", "Bulk upload"], ["/publisher/events", "Events"], ["/profile/publisher/edit", "My profile"]];
export default function PublisherNav({ active }) {
  return (
    <div className="flex gap-2 mb-6 flex-wrap">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} className={`px-4 py-1.5 rounded-full text-sm ${active === href ? "bg-forest-900 text-peach-50" : "bg-white border border-peach-200 text-forest-800 hover:border-gold-400"}`}>{label}</Link>
      ))}
    </div>
  );
}
