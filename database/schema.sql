-- Sebenza CV database structure (Postgres). Structure only: it holds no rows.
-- The app itself reads these tables through the types in helpers/schema.tsx.

CREATE TYPE ai_provider AS ENUM ('claude', 'gemini', 'chatgpt');
CREATE TYPE document_kind AS ENUM ('cv', 'cover_letter', 'z83', 'linkedin', 'interview_prep', 'application_email', 'gov_checklist', 'job_ad_analysis');
CREATE TYPE document_status AS ENUM ('draft', 'shared', 'approved', 'changes_requested');
CREATE TYPE order_status AS ENUM ('new', 'deposit_paid', 'in_progress', 'draft_sent', 'completed', 'cancelled');
CREATE TYPE package_id AS ENUM ('makeover', 'application_pack', 'premium', 'government', 'first_job');
CREATE TYPE review_status AS ENUM ('pending', 'approved', 'hidden');
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- Sign-in

CREATE TABLE users (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'user',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX idx_users_email ON users (email);
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));

CREATE TABLE user_passwords (
  id serial PRIMARY KEY,
  user_id integer NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  last_accessed timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX idx_sessions_expires_at ON sessions (expires_at);
CREATE INDEX idx_sessions_user_id ON sessions (user_id);

CREATE TABLE login_attempts (
  id serial PRIMARY KEY,
  email varchar(255) NOT NULL,
  attempted_at timestamp DEFAULT CURRENT_TIMESTAMP,
  success boolean DEFAULT false
);
CREATE INDEX login_attempts_cleanup_idx ON login_attempts (attempted_at) WHERE attempted_at IS NOT NULL;
CREATE INDEX login_attempts_email_fail_idx ON login_attempts (lower(email::text), attempted_at DESC) WHERE success = false;

CREATE TABLE password_reset_codes (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX password_reset_codes_user_idx ON password_reset_codes (user_id, created_at DESC);

-- Business settings: one row, edited on the admin page

CREATE TABLE business_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_number text NOT NULL DEFAULT '',
  business_email text NOT NULL DEFAULT '',
  bank_name text NOT NULL DEFAULT '',
  account_holder text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  branch_code text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  payment_link text NOT NULL DEFAULT '',
  payment_link_label text NOT NULL DEFAULT '',
  cash_send_number text NOT NULL DEFAULT ''
);

-- Orders

CREATE TABLE orders (
  id serial PRIMARY KEY,
  reference text NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  package package_id NOT NULL,
  addons jsonb NOT NULL DEFAULT '{}',
  price_lines jsonb NOT NULL DEFAULT '[]',
  total integer NOT NULL,
  deposit integer NOT NULL,
  amount_paid integer NOT NULL DEFAULT 0,
  is_launch_price boolean NOT NULL DEFAULT false,
  target_job text NOT NULL,
  experience_summary text,
  job_ad text,
  closing_date text,
  post_reference text,
  squad_names text,
  status order_status NOT NULL DEFAULT 'new',
  admin_notes text,
  popia_consent boolean NOT NULL,
  client_ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  heard_from text,
  referred_by_order_id integer REFERENCES orders (id) ON DELETE SET NULL,
  discount integer NOT NULL DEFAULT 0,
  referral_credit_used integer NOT NULL DEFAULT 0,
  data_erased boolean NOT NULL DEFAULT false
);
CREATE INDEX orders_client_ip_idx ON orders (client_ip, created_at);
CREATE INDEX orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX orders_phone_idx ON orders (phone);
CREATE INDEX orders_referred_by_idx ON orders (referred_by_order_id);
CREATE INDEX orders_status_idx ON orders (status);

CREATE TABLE order_events (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  status order_status NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_events_order_idx ON order_events (order_id, created_at);

CREATE TABLE intakes (
  id serial PRIMARY KEY,
  order_id integer NOT NULL UNIQUE REFERENCES orders (id) ON DELETE CASCADE,
  answers jsonb NOT NULL,
  files jsonb NOT NULL DEFAULT '[]',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Documents and AI drafts

CREATE TABLE order_documents (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  kind document_kind NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  z83 jsonb,
  provider ai_provider,
  ai_model text,
  status document_status NOT NULL DEFAULT 'draft',
  client_feedback text,
  shared_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  ai_notes text
);
CREATE INDEX order_documents_order_id_idx ON order_documents (order_id);

CREATE TABLE ai_generations (
  id serial PRIMARY KEY,
  order_id integer REFERENCES orders (id) ON DELETE SET NULL,
  document_id integer REFERENCES order_documents (id) ON DELETE SET NULL,
  kind document_kind NOT NULL,
  provider ai_provider NOT NULL,
  model text NOT NULL,
  credits numeric NOT NULL DEFAULT 0,
  duration_ms integer NOT NULL DEFAULT 0,
  success boolean NOT NULL DEFAULT true,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_generations_created_at_idx ON ai_generations (created_at);

-- Reviews and before-and-after examples

CREATE TABLE reviews (
  id serial PRIMARY KEY,
  order_id integer REFERENCES orders (id) ON DELETE SET NULL,
  display_name text NOT NULL,
  location text,
  package package_id,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  consent_publish boolean NOT NULL,
  source text NOT NULL DEFAULT 'website',
  status review_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX reviews_one_per_order ON reviews (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX reviews_status_idx ON reviews (status, created_at DESC);

CREATE TABLE showcase_items (
  id serial PRIMARY KEY,
  title text NOT NULL,
  package package_id,
  before_text text NOT NULL,
  after_text text NOT NULL,
  consent_confirmed boolean NOT NULL,
  published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
