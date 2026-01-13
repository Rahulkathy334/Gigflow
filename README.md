# GigFlow - Freelance Marketplace Platform

A full-featured freelance marketplace where clients can post jobs and freelancers can submit bids to work on them.

## Features Implemented

### Core Features

1. **User Authentication**
   - Secure sign-up and login system
   - Users can act as both clients (posting gigs) and freelancers (bidding on gigs)
   - JWT-based authentication with secure sessions

2. **Gig Management**
   - Browse all open gigs
   - Search gigs by title
   - Post new gigs with title, description, and budget
   - View gig details with all bids
   - Track status (Open/Assigned)

3. **Bidding System**
   - Freelancers can submit bids with custom price and proposal message
   - One bid per freelancer per gig
   - View all bids on your own gigs
   - Cannot bid on your own gigs

4. **Hiring Logic**
   - Clients can review all bids on their gigs
   - One-click hiring process
   - Atomic transaction ensures only one freelancer is hired per gig
   - When a freelancer is hired:
     - The gig status changes to "assigned"
     - The hired bid is marked as "hired"
     - All other pending bids are automatically rejected
   - Race condition protection using database transactions

5. **Real-Time Notifications**
   - Instant notifications when you're hired for a gig
   - No page refresh needed
   - Powered by Supabase real-time subscriptions

6. **User Dashboard**
   - Browse Gigs: View all open opportunities
   - My Gigs: Manage your posted gigs and review bids
   - My Bids: Track all gigs you've bid on and their status

## Technical Implementation

### Database Schema

**Gigs Table**
- id (uuid)
- title (text)
- description (text)
- budget (numeric)
- owner_id (uuid, references auth.users)
- status (text: 'open' or 'assigned')
- created_at, updated_at (timestamptz)

**Bids Table**
- id (uuid)
- gig_id (uuid, references gigs)
- freelancer_id (uuid, references auth.users)
- message (text)
- price (numeric)
- status (text: 'pending', 'hired', or 'rejected')
- created_at, updated_at (timestamptz)

### Security

- Row Level Security (RLS) enabled on all tables
- Gig owners can only view/manage their own gigs
- Freelancers can only view their own bids
- Gig owners can view all bids on their gigs
- Cannot bid on own gigs (enforced at database level)

### Bonus Features Implemented

1. **Transactional Integrity**
   - Custom database function `hire_freelancer()` ensures atomic operations
   - Prevents race conditions when multiple people try to hire simultaneously
   - Uses row-level locking to guarantee data consistency

2. **Real-Time Updates**
   - Supabase real-time subscriptions for instant notifications
   - Freelancers receive immediate notification when hired
   - No Socket.io needed - built into Supabase

## Getting Started

The application is already configured and ready to use. Simply start using the interface to:

1. Sign up for an account
2. Browse open gigs or post your own
3. Submit bids on interesting projects
4. Hire freelancers for your posted gigs
5. Receive real-time notifications when you're hired

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-Time**: Supabase Real-time subscriptions
- **State Management**: React Context API

## Architecture Highlights

- Clean component architecture with separation of concerns
- Type-safe TypeScript throughout
- Responsive design for mobile and desktop
- Optimistic UI updates for better user experience
- Professional error handling and loading states
- Production-ready build optimization
