import { Briefcase, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

type NavbarProps = {
  onNavigate: (view: 'gigs' | 'myGigs' | 'myBids') => void;
  currentView: 'gigs' | 'myGigs' | 'myBids';
};

export function Navbar({ onNavigate, currentView }: NavbarProps) {
  const { user, signOut } = useAuth();

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-2">
              <Briefcase className="w-8 h-8 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">GigFlow</span>
            </div>

            <div className="hidden md:flex space-x-4">
              <button
                onClick={() => onNavigate('gigs')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  currentView === 'gigs'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Browse Gigs
              </button>
              <button
                onClick={() => onNavigate('myGigs')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  currentView === 'myGigs'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                My Gigs
              </button>
              <button
                onClick={() => onNavigate('myBids')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  currentView === 'myBids'
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                My Bids
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700 hidden sm:block">
              {user?.email}
            </span>
            <button
              onClick={() => signOut()}
              className="flex items-center space-x-2 px-4 py-2 text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
