import { useState, useEffect } from 'react';
import { X, DollarSign, User, MessageSquare, CheckCircle } from 'lucide-react';
import { Gig, Bid, supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type GigDetailsModalProps = {
  gig: Gig;
  onClose: () => void;
  onUpdate: () => void;
};

type BidWithEmail = Bid & { freelancer_email: string };

export function GigDetailsModal({ gig, onClose, onUpdate }: GigDetailsModalProps) {
  const [bids, setBids] = useState<BidWithEmail[]>([]);
  const [message, setMessage] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  const isOwner = user?.id === gig.owner_id;
  const hasUserBid = bids.some(bid => bid.freelancer_id === user?.id);

  useEffect(() => {
    if (isOwner || hasUserBid) {
      loadBids();
    }
  }, [gig.id, isOwner]);

  const loadBids = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('bids')
        .select(`
          *,
          freelancer:freelancer_id (email)
        `)
        .eq('gig_id', gig.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const bidsWithEmail = data.map((bid: any) => ({
        ...bid,
        freelancer_email: bid.freelancer?.email || 'Unknown',
      }));

      setBids(bidsWithEmail);
    } catch (err) {
      console.error('Error loading bids:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { error: insertError } = await supabase.from('bids').insert({
        gig_id: gig.id,
        freelancer_id: user!.id,
        message,
        price: parseFloat(price),
      });

      if (insertError) throw insertError;

      setMessage('');
      setPrice('');
      loadBids();
      onUpdate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHire = async (bidId: string) => {
    if (!confirm('Are you sure you want to hire this freelancer? This action cannot be undone.')) {
      return;
    }

    setError('');
    try {
      const { data, error } = await supabase.rpc('hire_freelancer', {
        bid_id_param: bidId,
      });

      if (error) throw error;

      if (data && !data.success) {
        throw new Error(data.message);
      }

      loadBids();
      onUpdate();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to hire freelancer');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full my-8">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-lg">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{gig.title}</h2>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-1 text-green-600">
                  <DollarSign className="w-4 h-4" />
                  <span className="font-semibold">{gig.budget.toLocaleString()}</span>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    gig.status === 'open'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {gig.status === 'open' ? 'Open' : 'Assigned'}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="px-6 py-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
            <p className="text-gray-600 whitespace-pre-wrap">{gig.description}</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}

          {!isOwner && gig.status === 'open' && !hasUserBid && (
            <div className="mb-6 bg-blue-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Submit Your Bid</h3>
              <form onSubmit={handleSubmitBid} className="space-y-4">
                <div>
                  <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                    Your Price ($)
                  </label>
                  <input
                    id="price"
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    min="1"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter your bid amount"
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                    Proposal Message
                  </label>
                  <textarea
                    id="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Explain why you're the best fit for this project..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {submitting ? 'Submitting...' : 'Submit Bid'}
                </button>
              </form>
            </div>
          )}

          {(isOwner || hasUserBid) && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {isOwner ? 'Bids Received' : 'Your Bid'}
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({bids.length})
                </span>
              </h3>

              {loading ? (
                <div className="text-center py-8 text-gray-500">Loading bids...</div>
              ) : bids.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {isOwner ? 'No bids yet' : 'You haven\'t bid on this gig'}
                </div>
              ) : (
                <div className="space-y-4">
                  {bids.map((bid) => (
                    <div
                      key={bid.id}
                      className={`border rounded-lg p-4 ${
                        bid.status === 'hired'
                          ? 'bg-green-50 border-green-200'
                          : bid.status === 'rejected'
                          ? 'bg-gray-50 border-gray-200'
                          : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-medium text-gray-900">
                            {bid.freelancer_email}
                          </span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-1 text-green-600 font-semibold">
                            <DollarSign className="w-4 h-4" />
                            <span>{bid.price.toLocaleString()}</span>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              bid.status === 'hired'
                                ? 'bg-green-100 text-green-800'
                                : bid.status === 'rejected'
                                ? 'bg-gray-100 text-gray-600'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                          >
                            {bid.status.charAt(0).toUpperCase() + bid.status.slice(1)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-2 mb-3">
                        <MessageSquare className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                        <p className="text-gray-600 text-sm">{bid.message}</p>
                      </div>

                      {isOwner && bid.status === 'pending' && gig.status === 'open' && (
                        <button
                          onClick={() => handleHire(bid.id)}
                          className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Hire This Freelancer</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
