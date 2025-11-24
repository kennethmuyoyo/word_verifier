'use client';

import { useState, useEffect, useCallback } from 'react';

interface WordRow {
  word: string;
  gloss: string;
  status: string;
}

export default function Home() {
  const [unreviewedWords, setUnreviewedWords] = useState<WordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalWords, setTotalWords] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

  const fetchWords = useCallback(async () => {
    try {
      const res = await fetch('/api/words');
      if (!res.ok) throw new Error('Failed to fetch words');
      const data = await res.json();
      const allWords: WordRow[] = data.data;

      const unreviewed = allWords.filter(w => !w.status || w.status.trim() === '');
      setUnreviewedWords(unreviewed);
      setTotalWords(allWords.length);
      setReviewedCount(allWords.length - unreviewed.length);
      setError(null);
    } catch (err) {
      console.error(err);
      // Don't set global error on poll failure to avoid UI flicker, just log it
      // Only set error if it's the initial load
      if (loading) setError('Error loading words');
    } finally {
      setLoading(false);
    }
  }, [loading]);

  useEffect(() => {
    fetchWords();
    const interval = setInterval(fetchWords, 2000); // Poll every 2 seconds
    return () => clearInterval(interval);
  }, [fetchWords]);

  const handleStatusUpdate = async (status: string) => {
    const currentWord = unreviewedWords[0];
    if (!currentWord) return;

    // Optimistic update: remove the word immediately from the local list
    const newUnreviewed = unreviewedWords.slice(1);
    setUnreviewedWords(newUnreviewed);
    setReviewedCount(prev => prev + 1);

    try {
      const res = await fetch('/api/words', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ word: currentWord.word, status }),
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }

      // Fetch immediately to sync with server state
      fetchWords();
    } catch (err) {
      console.error('Error saving status:', err);
      setError('Failed to save status. Please try again.');
      // Revert optimistic update? It's tricky with polling. 
      // Better to just let the next poll fix it or show error.
      // For now, we show the error.
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">Loading...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-red-500">{error}</div>;

  const currentWord = unreviewedWords[0];

  if (!currentWord) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
        <h1 className="text-4xl font-bold mb-4 text-green-400">All Done!</h1>
        <p className="text-xl text-gray-300">There are no more words to review at this moment.</p>
        <div className="mt-8 text-gray-500 text-sm">
          Waiting for new words... (Polling)
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-4">
      <div className="max-w-2xl w-full bg-gray-800 rounded-2xl shadow-2xl p-8 border border-gray-700">
        <div className="flex justify-between items-center mb-8 text-sm text-gray-400">
          <span>Remaining: {unreviewedWords.length}</span>
          <span>{Math.round((reviewedCount / totalWords) * 100)}% Complete ({reviewedCount}/{totalWords})</span>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            {currentWord.word}
          </h1>
          <p className="text-2xl text-gray-300 font-light leading-relaxed">
            {currentWord.gloss}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => handleStatusUpdate('Accurate')}
            className="py-4 px-6 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold text-lg transition-all transform hover:scale-105 focus:ring-2 focus:ring-green-500 focus:outline-none shadow-lg"
          >
            Accurate
          </button>
          <button
            onClick={() => handleStatusUpdate('Inaccurate')}
            className="py-4 px-6 bg-yellow-600 hover:bg-yellow-700 text-white rounded-xl font-semibold text-lg transition-all transform hover:scale-105 focus:ring-2 focus:ring-yellow-500 focus:outline-none shadow-lg"
          >
            Inaccurate
          </button>
          <button
            onClick={() => handleStatusUpdate('Wrong Gloss')}
            className="py-4 px-6 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold text-lg transition-all transform hover:scale-105 focus:ring-2 focus:ring-red-500 focus:outline-none shadow-lg"
          >
            Wrong Gloss
          </button>
        </div>
      </div>
    </div>
  );
}
