import { DollarSign, Clock } from 'lucide-react';
import { Gig } from '../lib/supabase';

type GigCardProps = {
  gig: Gig;
  onViewDetails: (gig: Gig) => void;
  showStatus?: boolean;
};

export function GigCard({ gig, onViewDetails, showStatus = false }: GigCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xl font-semibold text-gray-900">{gig.title}</h3>
        {showStatus && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              gig.status === 'open'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {gig.status === 'open' ? 'Open' : 'Assigned'}
          </span>
        )}
      </div>

      <p className="text-gray-600 mb-4 line-clamp-2">{gig.description}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-1 text-green-600">
            <DollarSign className="w-4 h-4" />
            <span className="font-semibold">{gig.budget.toLocaleString()}</span>
          </div>
          <div className="flex items-center space-x-1 text-gray-500">
            <Clock className="w-4 h-4" />
            <span>{formatDate(gig.created_at)}</span>
          </div>
        </div>

        <button
          onClick={() => onViewDetails(gig)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          View Details
        </button>
      </div>
    </div>
  );
}
