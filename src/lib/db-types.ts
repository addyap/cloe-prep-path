export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/**
 * Row shapes for the learner data kept in the browser (src/lib/local-db.ts)
 * and the content in src/data/*.json. Originally generated from the old
 * Supabase schema; there is no database now, so edit these by hand.
 */
export type Database = {
  public: {
    Tables: {
      attempts: {
        Row: {
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          created_at: string;
          feedback: Json | null;
          id: string;
          is_correct: boolean | null;
          question_id: string;
          score: number | null;
          skill: Database["public"]["Enums"]["skill_type"];
          user_answer: string | null;
          user_id: string;
        };
        Insert: {
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          created_at?: string;
          feedback?: Json | null;
          id?: string;
          is_correct?: boolean | null;
          question_id: string;
          score?: number | null;
          skill: Database["public"]["Enums"]["skill_type"];
          user_answer?: string | null;
          user_id: string;
        };
        Update: {
          cefr_level?: Database["public"]["Enums"]["cefr_level"];
          created_at?: string;
          feedback?: Json | null;
          id?: string;
          is_correct?: boolean | null;
          question_id?: string;
          score?: number | null;
          skill?: Database["public"]["Enums"]["skill_type"];
          user_answer?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attempts_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      badges: {
        Row: {
          code: string;
          earned_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          code: string;
          earned_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          code?: string;
          earned_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      passages: {
        Row: {
          audio_url: string | null;
          body: string;
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          context_tag: Database["public"]["Enums"]["context_tag"];
          created_at: string;
          id: string;
          skill: Database["public"]["Enums"]["skill_type"];
          title: string;
          word_bank: Json | null;
        };
        Insert: {
          audio_url?: string | null;
          body: string;
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          context_tag?: Database["public"]["Enums"]["context_tag"];
          created_at?: string;
          id?: string;
          skill?: Database["public"]["Enums"]["skill_type"];
          title: string;
          word_bank?: Json | null;
        };
        Update: {
          audio_url?: string | null;
          body?: string;
          cefr_level?: Database["public"]["Enums"]["cefr_level"];
          context_tag?: Database["public"]["Enums"]["context_tag"];
          created_at?: string;
          id?: string;
          skill?: Database["public"]["Enums"]["skill_type"];
          title?: string;
          word_bank?: Json | null;
        };
        Relationships: [];
      };
      practice_sessions: {
        Row: {
          completed_at: string | null;
          id: string;
          mode: Database["public"]["Enums"]["session_mode"];
          skill: Database["public"]["Enums"]["skill_type"] | null;
          started_at: string;
          summary: Json | null;
          user_id: string;
        };
        Insert: {
          completed_at?: string | null;
          id?: string;
          mode: Database["public"]["Enums"]["session_mode"];
          skill?: Database["public"]["Enums"]["skill_type"] | null;
          started_at?: string;
          summary?: Json | null;
          user_id: string;
        };
        Update: {
          completed_at?: string | null;
          id?: string;
          mode?: Database["public"]["Enums"]["session_mode"];
          skill?: Database["public"]["Enums"]["skill_type"] | null;
          started_at?: string;
          summary?: Json | null;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          current_estimated_level: Database["public"]["Enums"]["cefr_level"] | null;
          daily_goal_minutes: number;
          full_name: string | null;
          id: string;
          onboarding_completed: boolean;
          target_cefr_level: Database["public"]["Enums"]["cefr_level"] | null;
        };
        Insert: {
          created_at?: string;
          current_estimated_level?: Database["public"]["Enums"]["cefr_level"] | null;
          daily_goal_minutes?: number;
          full_name?: string | null;
          id: string;
          onboarding_completed?: boolean;
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null;
        };
        Update: {
          created_at?: string;
          current_estimated_level?: Database["public"]["Enums"]["cefr_level"] | null;
          daily_goal_minutes?: number;
          full_name?: string | null;
          id?: string;
          onboarding_completed?: boolean;
          target_cefr_level?: Database["public"]["Enums"]["cefr_level"] | null;
        };
        Relationships: [];
      };
      question_reports: {
        Row: {
          created_at: string;
          id: string;
          question_id: string;
          reason: string | null;
          user_answer: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          question_id: string;
          reason?: string | null;
          user_answer?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          question_id?: string;
          reason?: string | null;
          user_answer?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_reports_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          audio_url: string | null;
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          context_tag: Database["public"]["Enums"]["context_tag"];
          correct_answer: string | null;
          created_at: string;
          explanation: string | null;
          id: string;
          options: Json | null;
          ordinal: number | null;
          passage_id: string | null;
          prompt_text: string;
          skill: Database["public"]["Enums"]["skill_type"];
          type: Database["public"]["Enums"]["question_type"];
        };
        Insert: {
          audio_url?: string | null;
          cefr_level: Database["public"]["Enums"]["cefr_level"];
          context_tag?: Database["public"]["Enums"]["context_tag"];
          correct_answer?: string | null;
          created_at?: string;
          explanation?: string | null;
          id?: string;
          options?: Json | null;
          ordinal?: number | null;
          passage_id?: string | null;
          prompt_text: string;
          skill: Database["public"]["Enums"]["skill_type"];
          type: Database["public"]["Enums"]["question_type"];
        };
        Update: {
          audio_url?: string | null;
          cefr_level?: Database["public"]["Enums"]["cefr_level"];
          context_tag?: Database["public"]["Enums"]["context_tag"];
          correct_answer?: string | null;
          created_at?: string;
          explanation?: string | null;
          id?: string;
          options?: Json | null;
          ordinal?: number | null;
          passage_id?: string | null;
          prompt_text?: string;
          skill?: Database["public"]["Enums"]["skill_type"];
          type?: Database["public"]["Enums"]["question_type"];
        };
        Relationships: [
          {
            foreignKeyName: "questions_passage_id_fkey";
            columns: ["passage_id"];
            isOneToOne: false;
            referencedRelation: "passages";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          created_at: string;
          current_period_end: string | null;
          id: string;
          plan: Database["public"]["Enums"]["subscription_plan"];
          status: Database["public"]["Enums"]["subscription_status"];
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          current_period_end?: string | null;
          id?: string;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          status?: Database["public"]["Enums"]["subscription_status"];
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          current_period_end?: string | null;
          id?: string;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          status?: Database["public"]["Enums"]["subscription_status"];
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_first_admin: { Args: { p_user_id: string }; Returns: undefined };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "admin" | "user";
      cefr_level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
      context_tag:
        | "email"
        | "meeting"
        | "call"
        | "negotiation"
        | "customer_service"
        | "general"
        | "tenses"
        | "prepositions"
        | "business_vocab"
        | "phrasal_verbs"
        | "formal_register"
        | "collocations"
        | "interview"
        | "role_play"
        | "discussion";
      question_type: "mcq" | "gap_fill" | "open_text" | "prompt" | "reconstruction" | "word_bank";
      session_mode: "practice" | "mock" | "skill_drill";
      skill_type: "listening" | "reading" | "grammar_vocab" | "writing" | "speaking";
      subscription_plan: "free" | "pro";
      subscription_status: "active" | "trialing" | "past_due" | "canceled" | "incomplete";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
