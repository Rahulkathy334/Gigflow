import { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import { AuthForm } from './components/AuthForm';
import { Navbar } from './components/Navbar';
import { GigCard } from './components/GigCard';
import { PostGigForm } from './components/PostGigForm';
import { GigDetailsModal } from './components/GigDetailsModal';
import { Notification } from './components/Notification';
import { supabase, Gig } from './lib/supabase';
import { Search, Plus, Briefcase } from 'lucide-react';

type View = 'gigs' | 'myGigs' | 'myBids';

function App() {
  const { user, loading: authLoading } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [currentView, setCurrentView] = useState<View>('gigs');
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);
  const [selectedGig, setSelectedGig] = useState<Gig | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadGigs();
      subscribeToUpdates();
    }
  }, [user, currentView]);

  const loadGigs = async () => {
    setLoading(true);
    try {
      let query = supabase.from('gigs').select('*').order('created_at', { ascending: false });

      if (currentView === 'gigs') {
        query = query.eq('status', 'open');
      } else if (currentView === 'myGigs') {
        query = query.eq('owner_id', user!.id);
      } else if (currentView === 'myBids') {
        const { data: bids } = await supabase
          .from('bids')
          .select('gig_id')
          .eq('freelancer_id', user!.id);

        if (bids && bids.length > 0) {
          const gigIds = bids.map((bid) => bid.gig_id);
          query = query.in('id', gigIds);
        } else {
          setGigs([]);
          setLoading(false);
          return;
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      setGigs(data || []);
    } catch (error) {
      console.error('Error loading gigs:', error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToUpdates = () => {
    const bidsChannel = supabase
      .channel('bids_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bids',
          filter: `freelancer_id=eq.${user!.id}`,
        },
        (payload) => {
          if (payload.new.status === 'hired') {
            supabase
              .from('gigs')
              .select('title')
              .eq('id', payload.new.gig_id)
              .maybeSingle()
              .then(({ data }) => {
                if (data) {
                  setNotification(`You have been hired for "${data.title}"!`);
                }
              });
            loadGigs();
          } else if (payload.new.status === 'rejected') {
            loadGigs();
          }
        }
      )
      .subscribe();

    return () => {
      bidsChannel.unsubscribe();
    };
  };

  const filteredGigs = gigs.filter((gig) =>
    gig.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center p-4">
        <AuthForm mode={authMode} onToggleMode={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onNavigate={setCurrentView} currentView={currentView} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {currentView === 'gigs' && 'Browse Gigs'}
                {currentView === 'myGigs' && 'My Posted Gigs'}
                {currentView === 'myBids' && 'Gigs I Bid On'}
              </h1>
              <p className="text-gray-600">
                {currentView === 'gigs' && 'Find your next freelance opportunity'}
                {currentView === 'myGigs' && 'Manage your job postings and review bids'}
                {currentView === 'myBids' && 'Track your bid submissions and status'}
              </p>
            </div>

            {currentView !== 'myBids' && (
              <button
                onClick={() => setShowPostForm(true)}
                className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
              >
                <Plus className="w-5 h-5" />
                <span>Post a Gig</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search gigs by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Loading gigs...</p>
          </div>
        ) : filteredGigs.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-sm">
            <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No gigs found</h3>
            <p className="text-gray-600 mb-6">
              {searchQuery
                ? 'Try adjusting your search'
                : currentView === 'myGigs'
                ? 'Post your first gig to get started'
                : currentView === 'myBids'
                ? 'Start bidding on gigs to see them here'
                : 'Check back later for new opportunities'}
            </p>
            {currentView !== 'myBids' && !searchQuery && (
              <button
                onClick={() => setShowPostForm(true)}
                className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <Plus className="w-5 h-5" />
                <span>Post a Gig</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGigs.map((gig) => (
              <GigCard
                key={gig.id}
                gig={gig}
                onViewDetails={setSelectedGig}
                showStatus={currentView !== 'gigs'}
              />
            ))}
          </div>
        )}
      </main>

      {showPostForm && (
        <PostGigForm
          onClose={() => setShowPostForm(false)}
          onSuccess={() => {
            loadGigs();
            setNotification('Gig posted successfully!');
          }}
        />
      )}

      {selectedGig && (
        <GigDetailsModal
          gig={selectedGig}
          onClose={() => setSelectedGig(null)}
          onUpdate={() => {
            loadGigs();
            setSelectedGig(null);
          }}
        />
      )}

      {notification && (
        <Notification message={notification} onClose={() => setNotification(null)} />
      )}
    </div>
  );
}

export default App;
