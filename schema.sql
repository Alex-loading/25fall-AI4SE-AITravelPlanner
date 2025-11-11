create table public.expenses (
  id uuid not null default gen_random_uuid (),
  plan_id uuid not null,
  user_id uuid not null,
  amount numeric(10, 2) not null,
  category character varying(50) not null,
  description text null,
  expense_date timestamp with time zone null default CURRENT_TIMESTAMP,
  location character varying(200) null,
  receipt_url character varying(500) null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint expenses_pkey primary key (id),
  constraint expenses_plan_id_fkey foreign KEY (plan_id) references travel_plans (id) on delete CASCADE,
  constraint expenses_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint valid_amount check ((amount >= (0)::numeric)),
  constraint valid_category check (
    (
      (category)::text = any (
        (
          array[
            'transportation'::character varying,
            'accommodation'::character varying,
            'dining'::character varying,
            'tickets'::character varying,
            'shopping'::character varying,
            'other'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_expenses_plan_id on public.expenses using btree (plan_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_user_id on public.expenses using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_category on public.expenses using btree (category) TABLESPACE pg_default;

create index IF not exists idx_expenses_expense_date on public.expenses using btree (expense_date desc) TABLESPACE pg_default;

create trigger set_expenses_updated_at BEFORE
update on expenses for EACH row
execute FUNCTION handle_expenses_updated_at ();


create table public.expenses (
  id uuid not null default gen_random_uuid (),
  plan_id uuid not null,
  user_id uuid not null,
  amount numeric(10, 2) not null,
  category character varying(50) not null,
  description text null,
  expense_date timestamp with time zone null default CURRENT_TIMESTAMP,
  location character varying(200) null,
  receipt_url character varying(500) null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint expenses_pkey primary key (id),
  constraint expenses_plan_id_fkey foreign KEY (plan_id) references travel_plans (id) on delete CASCADE,
  constraint expenses_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint valid_amount check ((amount >= (0)::numeric)),
  constraint valid_category check (
    (
      (category)::text = any (
        (
          array[
            'transportation'::character varying,
            'accommodation'::character varying,
            'dining'::character varying,
            'tickets'::character varying,
            'shopping'::character varying,
            'other'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_expenses_plan_id on public.expenses using btree (plan_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_user_id on public.expenses using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_category on public.expenses using btree (category) TABLESPACE pg_default;

create index IF not exists idx_expenses_expense_date on public.expenses using btree (expense_date desc) TABLESPACE pg_default;

create trigger set_expenses_updated_at BEFORE
update on expenses for EACH row
execute FUNCTION handle_expenses_updated_at ();


create table public.expenses (
  id uuid not null default gen_random_uuid (),
  plan_id uuid not null,
  user_id uuid not null,
  amount numeric(10, 2) not null,
  category character varying(50) not null,
  description text null,
  expense_date timestamp with time zone null default CURRENT_TIMESTAMP,
  location character varying(200) null,
  receipt_url character varying(500) null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint expenses_pkey primary key (id),
  constraint expenses_plan_id_fkey foreign KEY (plan_id) references travel_plans (id) on delete CASCADE,
  constraint expenses_user_id_fkey foreign KEY (user_id) references auth.users (id) on delete CASCADE,
  constraint valid_amount check ((amount >= (0)::numeric)),
  constraint valid_category check (
    (
      (category)::text = any (
        (
          array[
            'transportation'::character varying,
            'accommodation'::character varying,
            'dining'::character varying,
            'tickets'::character varying,
            'shopping'::character varying,
            'other'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_expenses_plan_id on public.expenses using btree (plan_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_user_id on public.expenses using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_category on public.expenses using btree (category) TABLESPACE pg_default;

create index IF not exists idx_expenses_expense_date on public.expenses using btree (expense_date desc) TABLESPACE pg_default;

create trigger set_expenses_updated_at BEFORE
update on expenses for EACH row
execute FUNCTION handle_expenses_updated_at ();