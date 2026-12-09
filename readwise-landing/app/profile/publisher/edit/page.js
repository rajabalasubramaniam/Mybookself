"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../../lib/supabase/client";
import ImageUpload from "../../../../components/ImageUpload";

export default function PublisherEditProfile() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");
    const [companyName, setCompanyName] = useState("");
    const [description, setDescription] = useState("");
    const [website, setWebsite] = useState("");
    const [address, setAddress] = useState("");
    const [contactEmail, setContactEmail] = useState("");
    const [logoUrl, setLogoUrl] = useState("");
    const [history, setHistory] = useState("");
    const [achievements, setAchievements] = useState("");
    const [foundedYear, setFoundedYear] = useState("");
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    useEffect(() => {
        async function loadProfile() {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    router.push('/auth/login');
                    return;
                }

                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single();
                if (profileError) throw profileError;

                const { data: publisher, error: publisherError } = await supabase
                    .from('publisher_profiles')
                    .select('*')
                    .eq('id', user.id)
                    .maybeSingle();

                setFullName(profile.full_name || '');
                setUsername(profile.username || '');
                setCompanyName(publisher?.company_name || '');
                setDescription(publisher?.description || '');
                setWebsite(publisher?.website || '');
                setAddress(publisher?.address || '');
                setContactEmail(publisher?.contact_email || '');
                setLogoUrl(publisher?.logo_url || '');
                setHistory(publisher?.history || '');
                setAchievements(publisher?.achievements || '');
                setFoundedYear(publisher?.founded_year ? String(publisher.founded_year) : '');
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadProfile();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccess(false);

        try {
            const { data: { user } } = await supabase.auth.getUser();

            await supabase
                .from('profiles')
                .update({
                    full_name: fullName,
                    username: username,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);

            const { error: publisherError } = await supabase
                .from('publisher_profiles')
                .upsert({
                    id: user.id,
                    company_name: companyName,
                    description,
                    website,
                    address,
                    contact_email: contactEmail,
                    logo_url: logoUrl || null,
                    history: history || null,
                    achievements: achievements || null,
                    founded_year: foundedYear ? parseInt(foundedYear) : null,
                }, { onConflict: 'id' });

            if (publisherError) throw publisherError;

            setSuccess(true);
            setTimeout(() => router.push('/publisher/dashboard'), 1500);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-900 border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-2xl mx-auto px-4">
                <div className="bg-white rounded-xl shadow p-8">
                    <h1 className="text-3xl font-bold text-blue-900 mb-8">Edit Publisher Profile</h1>

                    {error && (
                        <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">{error}</div>
                    )}
                    {success && (
                        <div className="mb-6 p-4 bg-green-100 text-green-700 rounded-lg">
                            Profile updated! Redirecting...
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <ImageUpload id="logo" label="Logo" value={logoUrl} onChange={setLogoUrl} />
                        <div>
                            <label className="block text-gray-700 mb-2">Your Name (Contact Person)</label>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Company Name</label>
                            <input
                                type="text"
                                value={companyName}
                                onChange={(e) => setCompanyName(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                rows="4"
                                placeholder="About your publishing house..."
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Year founded</label>
                            <input type="number" min="1400" max="2100" value={foundedYear} onChange={(e) => setFoundedYear(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900" />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Our history</label>
                            <textarea value={history} onChange={(e) => setHistory(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900" rows="5" placeholder="How the press began, what you stand for..." />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Achievements and awards</label>
                            <textarea value={achievements} onChange={(e) => setAchievements(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900" rows="4" placeholder="One per line, for example: Winner, State Book Fair 2024" />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Website</label>
                            <input
                                type="url"
                                value={website}
                                onChange={(e) => setWebsite(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                placeholder="https://..."
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Address</label>
                            <input
                                type="text"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                placeholder="City, Country"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-700 mb-2">Contact Email</label>
                            <input
                                type="email"
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-900"
                            />
                        </div>

                        <div className="flex space-x-4">
                            <button
                                type="submit"
                                disabled={saving}
                                className="bg-blue-900 text-white px-6 py-3 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>
                            <Link
                                href="/publisher/dashboard"
                                className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600"
                            >
                                Cancel
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}