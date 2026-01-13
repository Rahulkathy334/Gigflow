/*
  # GigFlow Marketplace Schema

  1. New Tables
    - `gigs`
      - `id` (uuid, primary key)
      - `title` (text) - Job title
      - `description` (text) - Job description
      - `budget` (numeric) - Job budget
      - `owner_id` (uuid) - References auth.users
      - `status` (text) - Either 'open' or 'assigned'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `bids`
      - `id` (uuid, primary key)
      - `gig_id` (uuid) - References gigs table
      - `freelancer_id` (uuid) - References auth.users
      - `message` (text) - Bid message/proposal
      - `price` (numeric) - Bid amount
      - `status` (text) - Either 'pending', 'hired', or 'rejected'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Gigs: Anyone can view open gigs, only owners can update/delete
    - Bids: Freelancers can create bids, gig owners can view all bids for their gigs
    - Atomic hiring logic to prevent race conditions
*/

-- Create gigs table
CREATE TABLE IF NOT EXISTS gigs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  budget numeric NOT NULL CHECK (budget > 0),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assigned')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bids table
CREATE TABLE IF NOT EXISTS bids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gig_id uuid NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL,
  price numeric NOT NULL CHECK (price > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'hired', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(gig_id, freelancer_id)
);

-- Enable RLS
ALTER TABLE gigs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;

-- Gigs policies
CREATE POLICY "Anyone can view open gigs"
  ON gigs FOR SELECT
  USING (status = 'open' OR auth.uid() = owner_id);

CREATE POLICY "Authenticated users can create gigs"
  ON gigs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Gig owners can update their gigs"
  ON gigs FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Gig owners can delete their gigs"
  ON gigs FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- Bids policies
CREATE POLICY "Gig owners can view all bids for their gigs"
  ON bids FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM gigs
      WHERE gigs.id = bids.gig_id
      AND gigs.owner_id = auth.uid()
    )
    OR auth.uid() = freelancer_id
  );

CREATE POLICY "Authenticated users can create bids"
  ON bids FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = freelancer_id
    AND EXISTS (
      SELECT 1 FROM gigs
      WHERE gigs.id = gig_id
      AND gigs.status = 'open'
      AND gigs.owner_id != auth.uid()
    )
  );

CREATE POLICY "Gig owners can update bids for their gigs"
  ON bids FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM gigs
      WHERE gigs.id = bids.gig_id
      AND gigs.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gigs
      WHERE gigs.id = bids.gig_id
      AND gigs.owner_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gigs_status ON gigs(status);
CREATE INDEX IF NOT EXISTS idx_gigs_owner ON gigs(owner_id);
CREATE INDEX IF NOT EXISTS idx_bids_gig ON bids(gig_id);
CREATE INDEX IF NOT EXISTS idx_bids_freelancer ON bids(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_bids_status ON bids(status);

-- Function to handle hiring with transaction safety
CREATE OR REPLACE FUNCTION hire_freelancer(bid_id_param uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_bid bids%ROWTYPE;
  target_gig gigs%ROWTYPE;
  result json;
BEGIN
  -- Get the bid and lock the row
  SELECT * INTO target_bid
  FROM bids
  WHERE id = bid_id_param
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'message', 'Bid not found');
  END IF;

  -- Get the gig and lock the row
  SELECT * INTO target_gig
  FROM gigs
  WHERE id = target_bid.gig_id
  FOR UPDATE;

  -- Check if the current user is the gig owner
  IF target_gig.owner_id != auth.uid() THEN
    RETURN json_build_object('success', false, 'message', 'Unauthorized');
  END IF;

  -- Check if gig is still open
  IF target_gig.status != 'open' THEN
    RETURN json_build_object('success', false, 'message', 'Gig is already assigned');
  END IF;

  -- Update the gig status to assigned
  UPDATE gigs
  SET status = 'assigned', updated_at = now()
  WHERE id = target_gig.id;

  -- Update the hired bid
  UPDATE bids
  SET status = 'hired', updated_at = now()
  WHERE id = bid_id_param;

  -- Reject all other bids for this gig
  UPDATE bids
  SET status = 'rejected', updated_at = now()
  WHERE gig_id = target_gig.id
  AND id != bid_id_param
  AND status = 'pending';

  RETURN json_build_object(
    'success', true,
    'message', 'Freelancer hired successfully',
    'gig_id', target_gig.id,
    'bid_id', bid_id_param,
    'freelancer_id', target_bid.freelancer_id
  );
END;
$$;