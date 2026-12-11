"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import axios from "axios";
import Notification from "../../../components/Notification";
import Link from "next/link";
import CoverUpload from "../../../components/CoverUpload";
import Icon from "../../../components/Icon";

// Predefined genre list
const genres = [
  "Fiction",
  "Non-fiction",
  "Mystery",
  "Thriller",
  "Science Fiction",
  "Fantasy",
  "Romance",
  "Biography",
  "History",
  "Self-Help",
  "Poetry",
  "Horror",
  "Adventure",
  "Young Adult",
  "Children's",
  "Other"
];

export default function AddBook() {
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searching, setSearching] = useState(false);
    const [manualEntry, setManualEntry] = useState(false);
    const [shelf, setShelf] = useState({ shelf_location: "", bought_at: "" });
    const [coverOverrides, setCoverOverrides] = useState({});
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [showNotification, setShowNotification] = useState(false);
    const router = useRouter();
    const supabase = createClient();

    // Manual entry form state
    const [manualBook, setManualBook] = useState({
        title: "",
        author: "",
        isbn: "",
        total_pages: "",
        cover_url: "",
        genre: "",  // NEW: genre field
    });

    const searchBooks = async () => {
        if (!searchQuery.trim()) {
            setError("Please enter a search term");
            return;
        }
        
        setSearching(true);
        setError(null);
        setSearchResults([]);
        
        try {
            let books = [];
            try {
                // Primary: Open Library (free, no key needed)
                const response = await axios.get(
                    "https://openlibrary.org/search.json",
                    {
                        params: {
                            q: searchQuery.trim(),
                            limit: 20,
                            fields: "key,title,author_name,number_of_pages_median,isbn,cover_i,subject",
                        },
                        timeout: 10000,
                    }
                );
                books = (response.data.docs || []).map(doc => {
                    const isbn13 = (doc.isbn || []).find(i => i.length === 13) || doc.isbn?.[0];
                    const subjects = (doc.subject || []).map(s => s.toLowerCase());
                    const genre = genres.find(g => subjects.some(s => s.includes(g.toLowerCase()))) || "";
                    return {
                        id: doc.key,
                        title: doc.title || "Unknown Title",
                        authors: doc.author_name || ["Unknown Author"],
                        pageCount: doc.number_of_pages_median || 0,
                        coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
                        isbn: isbn13,
                        genre,
                    };
                });
            } catch (olErr) {
                console.log("Open Library failed, trying Google Books:", olErr.message);
                // Backup: Google Books
                const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY;
                let url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchQuery)}&maxResults=20`;
                if (apiKey) url += `&key=${apiKey}`;
                const response = await axios.get(url);
                books = (response.data.items || []).map(item => {
                    const volumeInfo = item.volumeInfo || {};
                    const imageLinks = volumeInfo.imageLinks || {};
                    return {
                        id: item.id,
                        title: volumeInfo.title || "Unknown Title",
                        authors: volumeInfo.authors || ["Unknown Author"],
                        pageCount: volumeInfo.pageCount || 0,
                        coverUrl: imageLinks.thumbnail?.replace('http:', 'https:') || null,
                        isbn: volumeInfo.industryIdentifiers?.find(id => id.type === "ISBN_13")?.identifier,
                        genre: volumeInfo.categories?.[0] || "",
                    };
                });
            }

            if (books.length > 0) {
                setSearchResults(books);
            } else {
                setSearchResults([]);
                setError("No books found. Try a different search term.");
            }
        } catch (err) {
            setError("Failed to search books. Please try again.");
        } finally {
            setSearching(false);
        }
    };

    const addBookToLibrary = async (bookData) => {
        setLoading(true);
        setError(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/auth/login');
                return;
            }

            const bookToInsert = {
                user_id: user.id,
                title: bookData.title,
                author: bookData.authors ? bookData.authors.join(', ') : bookData.author,
                isbn: bookData.isbn,
                cover_url: bookData.coverUrl || bookData.cover_url,
                total_pages: bookData.pageCount || bookData.total_pages || 0,
                status: 'unread',
                reading_status: 'queue',  // NEW: default reading status
                shelf_location: shelf.shelf_location.trim() || null,
                bought_at: shelf.bought_at.trim() || null,
                genre: bookData.genre || null,  // NEW: genre field
                current_page: 0,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };

            const { error } = await supabase.from('books').insert([bookToInsert]);

            if (error) throw error;

            setSuccess(true);
            setShowNotification(true);
            setTimeout(() => {
                router.push('/books');
            }, 2000);
        } catch (err) {
            console.error('Error adding book:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleManualSubmit = async (e) => {
        e.preventDefault();
        if (!manualBook.title.trim()) {
            setError("Title is required");
            return;
        }
        await addBookToLibrary(manualBook);
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4">
                {showNotification && (
                    <Notification 
                        message="Book added successfully!" 
                        onClose={() => setShowNotification(false)}
                    />
                )}

                <div className="mb-8">
                    <Link href="/books" className="text-blue-900 hover:underline mb-4 inline-block">
                        ← Back to Library
                    </Link>
                    <h1 className="text-3xl font-bold text-blue-900">Add books to your shelf</h1>
                    <p className="text-gray-600 mt-2">Choose the quickest way for the books in your hand.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">
                        <strong>Error:</strong> {error}
                    </div>
                )}

                <Link href="/books/scan" className="block mb-4 p-5 bg-blue-900 text-white rounded-xl shadow hover:bg-blue-800">
                    <span className="text-lg font-semibold"><Icon name="scan" size={20} /> Scan barcodes</span>
                    <span className="block text-sm text-blue-100 mt-1">Fastest for many books: scan a whole shelf with your phone camera, then save them all at once.</span>
                </Link>

                <Link href="/books/import" className="block mb-4 p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow">
                    <span className="font-semibold text-blue-900">Import from a file (CSV)</span>
                    <span className="block text-sm text-gray-600 mt-1">Have hundreds of books in a spreadsheet or Goodreads? Add them all at once.</span>
                </Link>

                <div className="flex space-x-4 mb-6">
                    <button
                        onClick={() => setManualEntry(false)}
                        className={`px-6 py-3 rounded-lg font-medium transition ${
                            !manualEntry ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-700'
                        }`}
                    >
                        <Icon name="search" size={16} /> Search books
                    </button>
                    <button
                        onClick={() => setManualEntry(true)}
                        className={`px-6 py-3 rounded-lg font-medium transition ${
                            manualEntry ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-700'
                        }`}
                    >
                        <Icon name="note" size={16} /> Manual entry
                    </button>
                </div>

                <div className="bg-white rounded-xl shadow p-4 mb-6 grid md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="shelf_location" className="block text-sm text-gray-700 font-medium mb-1">Shelf or room (optional)</label>
                        <input id="shelf_location" type="text" value={shelf.shelf_location} onChange={(e) => setShelf({ ...shelf, shelf_location: e.target.value })} placeholder="e.g. Hall shelf 2" className="w-full px-3 py-2 border rounded-lg" />
                    </div>
                    <div>
                        <label htmlFor="bought_at" className="block text-sm text-gray-700 font-medium mb-1">Bought at (optional)</label>
                        <input id="bought_at" type="text" value={shelf.bought_at} onChange={(e) => setShelf({ ...shelf, bought_at: e.target.value })} placeholder="e.g. Chennai Book Fair 2026" className="w-full px-3 py-2 border rounded-lg" />
                    </div>
                    <p className="md:col-span-2 text-xs text-gray-500">These apply to every book you add on this page.</p>
                </div>

                {!manualEntry ? (
                    // Search Mode
                    <>
                        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
                            <div className="flex flex-col md:flex-row gap-3">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && searchBooks()}
                                    placeholder="Search by title, author, or ISBN..."
                                    className="flex-1 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                    disabled={searching}
                                />
                                <button
                                    onClick={searchBooks}
                                    disabled={searching || !searchQuery.trim()}
                                    className="bg-blue-900 text-white px-8 py-3 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                                >
                                    {searching ? "Searching..." : "Search"}
                                </button>
                            </div>
                        </div>

                        {searchResults.length > 0 && (
                            <div className="space-y-4">
                                <h2 className="text-xl font-semibold">Found {searchResults.length} books</h2>
                                {searchResults.map((book) => (
                                    <div key={book.id} className="bg-white rounded-xl shadow-lg p-6">
                                        <div className="flex flex-col md:flex-row gap-6">
                                            {(coverOverrides[book.id] || book.coverUrl) ? (
                                                <img src={coverOverrides[book.id] || book.coverUrl} alt={book.title} className="w-24 h-32 object-cover rounded-lg" />
                                            ) : (
                                                <div className="w-24 h-32 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-400">No cover</div>
                                            )}
                                            <div className="flex-1">
                                                <h3 className="text-xl font-semibold text-blue-900">{book.title}</h3>
                                                <p className="text-gray-600">by {book.authors.join(', ')}</p>
                                                {book.genre && <p className="text-sm text-gray-500 mt-1">Genre: {book.genre}</p>}
                                                {book.pageCount > 0 && <p className="text-sm text-gray-500">{book.pageCount} pages</p>}
                                                {!book.coverUrl && (
                                                    <div className="mt-2">
                                                        <CoverUpload compact id={`cover-${book.id}`} value={coverOverrides[book.id]} onChange={(url) => setCoverOverrides({ ...coverOverrides, [book.id]: url })} />
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => addBookToLibrary({ ...book, coverUrl: coverOverrides[book.id] || book.coverUrl })}
                                                disabled={loading}
                                                className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
                                            >
                                                {loading ? "Adding..." : "+ Add to Library"}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    // Manual Entry Mode
                    <div className="bg-white rounded-xl shadow-lg p-8">
                        <h2 className="text-2xl font-bold text-blue-900 mb-6">Add Book Manually</h2>
                        <form onSubmit={handleManualSubmit} className="space-y-5">
                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Title *</label>
                                <input
                                    type="text"
                                    required
                                    value={manualBook.title}
                                    onChange={(e) => setManualBook({...manualBook, title: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                />
                            </div>

                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Author</label>
                                <input
                                    type="text"
                                    value={manualBook.author}
                                    onChange={(e) => setManualBook({...manualBook, author: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                />
                            </div>

                            {/* NEW: Genre Dropdown */}
                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Genre</label>
                                <select
                                    value={manualBook.genre}
                                    onChange={(e) => setManualBook({...manualBook, genre: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                >
                                    <option value="">Select Genre (Optional)</option>
                                    {genres.map(g => (
                                        <option key={g} value={g}>{g}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-gray-700 font-medium mb-2">ISBN</label>
                                <input
                                    type="text"
                                    value={manualBook.isbn}
                                    onChange={(e) => setManualBook({...manualBook, isbn: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                />
                            </div>

                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Total Pages</label>
                                <input
                                    type="number"
                                    value={manualBook.total_pages}
                                    onChange={(e) => setManualBook({...manualBook, total_pages: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                    min="1"
                                />
                            </div>

                            <CoverUpload
                                value={manualBook.cover_url}
                                onChange={(url) => setManualBook({ ...manualBook, cover_url: url })}
                            />

                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Cover Image URL (optional)</label>
                                <input
                                    type="url"
                                    value={manualBook.cover_url}
                                    onChange={(e) => setManualBook({...manualBook, cover_url: e.target.value})}
                                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-900"
                                    placeholder="https://..."
                                />
                            </div>

                            <div className="flex space-x-4 pt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                                >
                                    {loading ? "Adding..." : "Add Book to Library"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setManualEntry(false)}
                                    className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
}