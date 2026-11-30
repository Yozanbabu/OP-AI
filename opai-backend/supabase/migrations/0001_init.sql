
-- ============================================================
-- OPAI FOUNDATION - SUPABASE DATABASE
-- PostgreSQL + Supabase Auth + Row Level Security
-- Fresh database installation
-- ============================================================

-- 1. PROFILES
-- Automatically connected to Supabase Auth users.

CREATE TABLE public.profiles (
    user_id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,

    email TEXT,
    display_name TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. CONVERSATIONS
-- Every conversation belongs to exactly one user.

CREATE TABLE public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,

    title TEXT NOT NULL DEFAULT 'New chat'
        CHECK (length(trim(title)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Required for the composite ownership foreign key.
    CONSTRAINT conversations_id_user_unique
        UNIQUE (id, user_id)
);


-- 3. MESSAGES
-- Each message must belong to its owner's conversation.

CREATE TABLE public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id UUID NOT NULL,
    user_id UUID NOT NULL DEFAULT auth.uid(),

    role TEXT NOT NULL
        CHECK (role IN ('user', 'assistant')),

    content TEXT NOT NULL
        CHECK (length(trim(content)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT messages_conversation_owner_fk
        FOREIGN KEY (conversation_id, user_id)
        REFERENCES public.conversations(id, user_id)
        ON DELETE CASCADE
);


-- 4. SUBJECTS
-- Academic information for each user.

CREATE TABLE public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,

    name TEXT NOT NULL
        CHECK (length(trim(name)) > 0),

    credits INTEGER NOT NULL DEFAULT 0
        CHECK (credits >= 0),

    grade TEXT,

    attendance_pct DOUBLE PRECISION
        CHECK (
            attendance_pct IS NULL
            OR attendance_pct BETWEEN 0 AND 100
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 5. DOCUMENTS
-- Stores document metadata, not actual file contents.

CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,

    module TEXT NOT NULL
        CHECK (length(trim(module)) > 0),

    object_key TEXT NOT NULL
        CHECK (length(trim(object_key)) > 0),

    filename TEXT NOT NULL
        CHECK (length(trim(filename)) > 0),

    content_type TEXT NOT NULL,

    size_bytes BIGINT NOT NULL
        CHECK (size_bytes > 0),

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'ready')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- A file key must be unique for each user.
    CONSTRAINT documents_user_object_unique
        UNIQUE (user_id, object_key)
);


-- ============================================================
-- 6. INDEXES
-- Improve database query performance.
-- ============================================================

CREATE INDEX conversations_user_created_idx
ON public.conversations(user_id, created_at DESC);

CREATE INDEX messages_conversation_created_idx
ON public.messages(conversation_id, created_at);

CREATE INDEX messages_user_idx
ON public.messages(user_id);

CREATE INDEX subjects_user_idx
ON public.subjects(user_id);

CREATE INDEX documents_user_created_idx
ON public.documents(user_id, created_at DESC);


-- ============================================================
-- 7. UPDATED_AT AUTOMATIC TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER conversations_updated_at
BEFORE UPDATE ON public.conversations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER subjects_updated_at
BEFORE UPDATE ON public.subjects
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- ============================================================
-- 8. AUTOMATIC PROFILE CREATION
-- Create a profile when a new user signs up.
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        user_id,
        email,
        display_name
    )
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(
            NEW.raw_user_meta_data ->> 'display_name',
            NEW.raw_user_meta_data ->> 'full_name'
        )
    )
    ON CONFLICT (user_id)
    DO UPDATE SET email = EXCLUDED.email;

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- 9. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- 10. DATABASE PERMISSIONS
-- ============================================================

REVOKE ALL ON TABLE
    public.profiles,
    public.conversations,
    public.messages,
    public.subjects,
    public.documents
FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.profiles,
    public.conversations,
    public.messages,
    public.subjects,
    public.documents
TO authenticated;


-- ============================================================
-- 11. RLS POLICIES
-- Each user can access only their own records.
-- ============================================================

-- PROFILES

CREATE POLICY "profiles_select_own"
ON public.profiles
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "profiles_insert_own"
ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "profiles_update_own"
ON public.profiles
FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "profiles_delete_own"
ON public.profiles
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));


-- CONVERSATIONS

CREATE POLICY "conversations_select_own"
ON public.conversations
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "conversations_insert_own"
ON public.conversations
FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "conversations_update_own"
ON public.conversations
FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "conversations_delete_own"
ON public.conversations
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));


-- MESSAGES
-- Authenticated clients can insert only user messages.
-- Assistant messages must be inserted by a trusted backend.

CREATE POLICY "messages_select_own"
ON public.messages
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "messages_insert_user"
ON public.messages
FOR INSERT TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'user'
);

CREATE POLICY "messages_update_user"
ON public.messages
FOR UPDATE TO authenticated
USING (
    user_id = (SELECT auth.uid())
    AND role = 'user'
)
WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'user'
);

CREATE POLICY "messages_delete_own"
ON public.messages
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));


-- SUBJECTS

CREATE POLICY "subjects_select_own"
ON public.subjects
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "subjects_insert_own"
ON public.subjects
FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "subjects_update_own"
ON public.subjects
FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "subjects_delete_own"
ON public.subjects
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));


-- DOCUMENTS

CREATE POLICY "documents_select_own"
ON public.documents
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY "documents_insert_own"
ON public.documents
FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "documents_update_own"
ON public.documents
FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "documents_delete_own"
ON public.documents
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));


-- ============================================================
-- 12. END OF OPAI DATABASE FOUNDATION
-- ============================================================
