"use client";
import Statistics from './Statistics';
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";
import Goals from './Goals';
import NextBook from '../../components/NextBook';
import ShelfHealth from '../../components/ShelfHealth';
import ReadingStreak from '../../components/ReadingStreak';
import FollowingStrip from '../../components/FollowingStrip';
import Challenges from './Challenges';
import { GettingStarted, ReaderTypeCard } from '../../components/GettingStarted';
import Icon from "../../components/Icon";

export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const supabase = createClient();

    useEffect(() => {
        async function loadDashboard() {
            try {
                // Get user
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    router.push('/auth/login');
                    return;
                }
                setUser(user);

                // Get profile
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single();
                if (profile?.role === 'publisher') { router.replace('/publisher/dashboard'); return; }
                if (profile?.role === 'writer') { router.replace('/writer/dashboard'); return; }
                setProfile(profile);

                // Get books
                const { data: books } = await supabase
                    .from('books')
                    .select('*')
                    .eq('user_id', user.id);
                setBooks(books || []);
            } catch (error) {
                console.error('Dashboard error:', error);
            } finally {
                setLoading(false);
            }
        }
        loadDashboard();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-900 border-t-transparent"></div>
                    <p className="mt-4 text-gray-600">Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    const totalBooks = books.length;
    const readingBooks = books.filter(b => b.reading_status === 'currently_reading').length;
    const finishedBooks = books.filter(b => b.reading_status === 'finished').length;

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 py-8">
                <h1 className="text-3xl font-bold text-blue-900 mb-8">
                    Welcome back, {profile?.full_name || user?.email}!
                </h1>

                <GettingStarted books={books} />

                {/* Stats Cards */}
                <div className="grid md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-xl shadow">
                        <h3 className="text-xl font-semibold mb-2">Your Library</h3>
                        <p className="text-4xl font-bold text-amber-500">{totalBooks}</p>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow">
                        <h3 className="text-xl font-semibold mb-2">Currently Reading</h3>
                        <p className="text-4xl font-bold text-green-600">{readingBooks}</p>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow">
                        <h3 className="text-xl font-semibold mb-2">Finished</h3>
                        <p className="text-4xl font-bold text-blue-900">{finishedBooks}</p>
                    </div>
                </div>

                {books.length > 0 && (
                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        <NextBook books={books} />
                        <ShelfHealth books={books} />
                        <ReadingStreak books={books} />
                        <ReaderTypeCard books={books} />
                    </div>
                )}

                <FollowingStrip />

                {/* Quick Actions */}
                <div className="grid md:grid-cols-2 gap-6">
                    <Link href="/books/add" 
                          className="bg-white p-6 rounded-xl shadow hover:shadow-lg border-2 border-dashed border-gray-300">
                        <h3 className="text-xl font-semibold text-blue-900"><Icon name="plus" size={20} className="mr-1" /> Add new book</h3>
                    </Link>
                    <Link href="/books" 
                          className="bg-white p-6 rounded-xl shadow hover:shadow-lg">
                        <h3 className="text-xl font-semibold text-blue-900"><Icon name="book" size={20} className="mr-1" /> My shelf</h3>
                    </Link>
					
					<Link href="/dashboard/my-reviews" 
						  className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
						<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="star" size={20} className="mr-1" /> My reviews</h3>
						<p className="text-gray-600">View and manage your book reviews</p>
					</Link>
					<Link href="/dashboard/statistics" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
						<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="chart" size={20} className="mr-1" /> My statistics</h3>
						<p className="text-gray-600">Discover your reading patterns and favorite genres</p>
						</Link>
					<Link href="/dashboard/recommendations" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
						<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="bookOpen" size={20} className="mr-1" /> Next book</h3>
						<p className="text-gray-600">Discover books you'll love</p>
					</Link>
					<Link href="/dashboard/writings" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
						<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="pen" size={20} className="mr-1" /> My writings</h3>
						<p className="text-gray-600">Long-form essays and personal reflections</p>
					</Link>

					<Link href={`/profile/${user.id}`} className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
							<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="user" size={20} className="mr-1" /> My profile</h3>
						<p className="text-gray-600">View your public profile</p>
					</Link>
					
					{profile.role === 'writer' && (
					<Link href="/writer/books" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
					<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="pen" size={20} className="mr-1" /> My books</h3>
					<p className="text-gray-600">Manage your written books</p>
					</Link>
					)}

					{profile.role === 'publisher' && (
					<Link href="/publisher/inventory" className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
					<h3 className="text-xl font-semibold text-blue-900 mb-2"><Icon name="box" size={20} className="mr-1" /> Inventory</h3>
					<p className="text-gray-600">Manage your stock and prices</p>
					</Link>
					)}
                </div>
				
				{/* Statistics component */}
				<div className="mt-12">
					<h2 className="text-2xl font-bold text-blue-900 mb-6">Your reading statistics</h2>
					<Statistics />
				</div>
				
				{/* Goals component */}
				<div className="mt-12">
					<Goals />
				</div>
				
				{/* Challenges */}
				<div className="mt-12">
					<Challenges />
				</div>
				
            </div>
        </div>
    );
}