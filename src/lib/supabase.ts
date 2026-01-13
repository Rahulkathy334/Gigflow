import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Gig = {
  id: string;
  title: string;
  description: string;
  budget: number;
  owner_id: string;
  status: 'open' | 'assigned';
  created_at: string;
  updated_at: string;
};

export type Bid = {
  id: string;
  gig_id: string;
  freelancer_id: string;
  message: string;
  price: number;
  status: 'pending' | 'hired' | 'rejected';
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  email: string;
};
