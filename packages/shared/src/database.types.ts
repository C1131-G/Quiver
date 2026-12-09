export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      activity_log: {
        Row: {
          at: string;
          detail: NonNullable<Json>;
          device_id: string | null;
          event: string;
          id: number;
          login_id: string | null;
          user_id: string | null;
        };
        Insert: {
          at?: string;
          detail?: NonNullable<Json>;
          device_id?: string | null;
          event: string;
          id?: never;
          login_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          at?: string;
          detail?: NonNullable<Json>;
          device_id?: string | null;
          event?: string;
          id?: never;
          login_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "activity_log_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      arrow_corrections: {
        Row: {
          arrow_id: string | null;
          arrow_no: number;
          corrected_at: string;
          corrected_by: string | null;
          end_no: number;
          id: number;
          new_value: string | null;
          old_value: string | null;
          reason: string | null;
          round_no: number;
          session_id: string;
        };
        Insert: {
          arrow_id?: string | null;
          arrow_no: number;
          corrected_at?: string;
          corrected_by?: string | null;
          end_no: number;
          id?: never;
          new_value?: string | null;
          old_value?: string | null;
          reason?: string | null;
          round_no: number;
          session_id: string;
        };
        Update: {
          arrow_id?: string | null;
          arrow_no?: number;
          corrected_at?: string;
          corrected_by?: string | null;
          end_no?: number;
          id?: never;
          new_value?: string | null;
          old_value?: string | null;
          reason?: string | null;
          round_no?: number;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "arrow_corrections_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrow_corrections_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrows";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrow_corrections_corrected_by_fkey";
            columns: ["corrected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrow_corrections_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["session_id"];
          },
          {
            foreignKeyName: "arrow_corrections_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session_summaries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrow_corrections_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      arrows: {
        Row: {
          arrow_diameter_mm: number | null;
          arrow_no: number;
          created_at: string;
          device_id: string | null;
          end_id: string;
          entered_at: string | null;
          entered_by: string | null;
          entry_mode: string | null;
          id: string;
          is_ten_plus_x: boolean | null;
          is_x: boolean | null;
          points: number | null;
          target_layout_version: number;
          target_x: number | null;
          target_y: number | null;
          updated_at: string;
          value: string;
        };
        Insert: {
          arrow_diameter_mm?: number | null;
          arrow_no: number;
          created_at?: string;
          device_id?: string | null;
          end_id: string;
          entered_at?: string | null;
          entered_by?: string | null;
          entry_mode?: string | null;
          id?: string;
          is_ten_plus_x?: never;
          is_x?: never;
          points?: never;
          target_layout_version?: number;
          target_x?: number | null;
          target_y?: number | null;
          updated_at?: string;
          value: string;
        };
        Update: {
          arrow_diameter_mm?: number | null;
          arrow_no?: number;
          created_at?: string;
          device_id?: string | null;
          end_id?: string;
          entered_at?: string | null;
          entered_by?: string | null;
          entry_mode?: string | null;
          id?: string;
          is_ten_plus_x?: never;
          is_x?: never;
          points?: never;
          target_layout_version?: number;
          target_x?: number | null;
          target_y?: number | null;
          updated_at?: string;
          value?: string;
        };
        Relationships: [
          {
            foreignKeyName: "arrows_end_id_fkey";
            columns: ["end_id"];
            isOneToOne: false;
            referencedRelation: "ends";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrows_entered_by_fkey";
            columns: ["entered_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      athletes: {
        Row: {
          aai_no: string | null;
          category_id: number;
          created_at: string;
          created_by: string | null;
          distance_id: number;
          event_id: number;
          full_name: string;
          gender: Database["public"]["Enums"]["gender"];
          id: string;
          id_no: string;
          is_active: boolean;
          target_face_id: number;
          trashed_at: string | null;
          updated_at: string;
        };
        Insert: {
          aai_no?: string | null;
          category_id: number;
          created_at?: string;
          created_by?: string | null;
          distance_id: number;
          event_id: number;
          full_name: string;
          gender: Database["public"]["Enums"]["gender"];
          id?: string;
          id_no: string;
          is_active?: boolean;
          target_face_id: number;
          trashed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          aai_no?: string | null;
          category_id?: number;
          created_at?: string;
          created_by?: string | null;
          distance_id?: number;
          event_id?: number;
          full_name?: string;
          gender?: Database["public"]["Enums"]["gender"];
          id?: string;
          id_no?: string;
          is_active?: boolean;
          target_face_id?: number;
          trashed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "athletes_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "athletes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "athletes_distance_id_fkey";
            columns: ["distance_id"];
            isOneToOne: false;
            referencedRelation: "distances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "athletes_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "athletes_target_face_id_fkey";
            columns: ["target_face_id"];
            isOneToOne: false;
            referencedRelation: "target_faces";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: number;
          is_active: boolean;
          name: string;
          sort_order: number;
        };
        Insert: {
          id?: never;
          is_active?: boolean;
          name: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      correction_requests: {
        Row: {
          arrow_id: string;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          id: string;
          proposed_value: string;
          reason: string;
          requested_by: string;
          session_id: string;
          status: string;
        };
        Insert: {
          arrow_id: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          id?: string;
          proposed_value: string;
          reason: string;
          requested_by?: string;
          session_id: string;
          status?: string;
        };
        Update: {
          arrow_id?: string;
          created_at?: string;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          id?: string;
          proposed_value?: string;
          reason?: string;
          requested_by?: string;
          session_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "correction_requests_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "correction_requests_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrows";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "correction_requests_decided_by_fkey";
            columns: ["decided_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "correction_requests_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "correction_requests_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["session_id"];
          },
          {
            foreignKeyName: "correction_requests_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session_summaries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "correction_requests_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      distances: {
        Row: {
          id: number;
          is_active: boolean;
          meters: number;
        };
        Insert: {
          id?: never;
          is_active?: boolean;
          meters: number;
        };
        Update: {
          id?: never;
          is_active?: boolean;
          meters?: number;
        };
        Relationships: [];
      };
      ends: {
        Row: {
          created_at: string;
          end_no: number;
          id: string;
          reopen_reason: string | null;
          round_id: string;
          submitted_at: string | null;
          was_submitted: boolean;
        };
        Insert: {
          created_at?: string;
          end_no: number;
          id?: string;
          reopen_reason?: string | null;
          round_id: string;
          submitted_at?: string | null;
          was_submitted?: boolean;
        };
        Update: {
          created_at?: string;
          end_no?: number;
          id?: string;
          reopen_reason?: string | null;
          round_id?: string;
          submitted_at?: string | null;
          was_submitted?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "ends_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          id: number;
          is_active: boolean;
          name: string;
          sort_order: number;
        };
        Insert: {
          id?: never;
          is_active?: boolean;
          name: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      login_attempts: {
        Row: {
          attempted_at: string;
          device_id: string | null;
          id: number;
          kind: string;
          login_id: string;
        };
        Insert: {
          attempted_at?: string;
          device_id?: string | null;
          id?: never;
          kind: string;
          login_id: string;
        };
        Update: {
          attempted_at?: string;
          device_id?: string | null;
          id?: never;
          kind?: string;
          login_id?: string;
        };
        Relationships: [];
      };
      password_reset_requests: {
        Row: {
          id: string;
          login_id: string;
          requested_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
        };
        Insert: {
          id?: string;
          login_id: string;
          requested_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Update: {
          id?: string;
          login_id?: string;
          requested_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "password_reset_requests_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          bow_discipline_id: number | null;
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          is_active: boolean;
          login_id: string;
          must_change_password: boolean;
          phone: string | null;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
        };
        Insert: {
          bow_discipline_id?: number | null;
          created_at?: string;
          email?: string | null;
          full_name: string;
          id: string;
          is_active?: boolean;
          login_id: string;
          must_change_password?: boolean;
          phone?: string | null;
          role: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Update: {
          bow_discipline_id?: number | null;
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          login_id?: string;
          must_change_password?: boolean;
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_bow_discipline_id_fkey";
            columns: ["bow_discipline_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      rounds: {
        Row: {
          arrows_per_end: number;
          created_at: string;
          distance_id: number;
          id: string;
          planned_ends: number;
          round_no: number;
          session_id: string;
          target_face_id: number;
        };
        Insert: {
          arrows_per_end: number;
          created_at?: string;
          distance_id: number;
          id?: string;
          planned_ends: number;
          round_no: number;
          session_id: string;
          target_face_id: number;
        };
        Update: {
          arrows_per_end?: number;
          created_at?: string;
          distance_id?: number;
          id?: string;
          planned_ends?: number;
          round_no?: number;
          session_id?: string;
          target_face_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "rounds_distance_id_fkey";
            columns: ["distance_id"];
            isOneToOne: false;
            referencedRelation: "distances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rounds_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["session_id"];
          },
          {
            foreignKeyName: "rounds_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session_summaries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rounds_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rounds_target_face_id_fkey";
            columns: ["target_face_id"];
            isOneToOne: false;
            referencedRelation: "target_faces";
            referencedColumns: ["id"];
          },
        ];
      };
      session_status_changes: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          id: string;
          new_status: Database["public"]["Enums"]["session_status"];
          old_status: Database["public"]["Enums"]["session_status"];
          reason: string;
          session_id: string;
        };
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status: Database["public"]["Enums"]["session_status"];
          old_status: Database["public"]["Enums"]["session_status"];
          reason: string;
          session_id: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_status?: Database["public"]["Enums"]["session_status"];
          old_status?: Database["public"]["Enums"]["session_status"];
          reason?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_status_changes_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_status_changes_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["session_id"];
          },
          {
            foreignKeyName: "session_status_changes_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session_summaries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_status_changes_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      session_template_athletes: {
        Row: {
          athlete_id: string;
          target_position: string | null;
          template_id: string;
        };
        Insert: {
          athlete_id: string;
          target_position?: string | null;
          template_id: string;
        };
        Update: {
          athlete_id?: string;
          target_position?: string | null;
          template_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_template_athletes_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "athletes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_template_athletes_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "session_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      session_template_coaches: {
        Row: {
          coach_id: string;
          template_id: string;
        };
        Insert: {
          coach_id: string;
          template_id: string;
        };
        Update: {
          coach_id?: string;
          template_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_template_coaches_coach_id_fkey";
            columns: ["coach_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_template_coaches_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "session_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      session_template_rounds: {
        Row: {
          arrows_per_end: number;
          distance_id: number | null;
          planned_ends: number;
          round_no: number;
          target_face_id: number | null;
          template_id: string;
        };
        Insert: {
          arrows_per_end: number;
          distance_id?: number | null;
          planned_ends: number;
          round_no: number;
          target_face_id?: number | null;
          template_id: string;
        };
        Update: {
          arrows_per_end?: number;
          distance_id?: number | null;
          planned_ends?: number;
          round_no?: number;
          target_face_id?: number | null;
          template_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_template_rounds_distance_id_fkey";
            columns: ["distance_id"];
            isOneToOne: false;
            referencedRelation: "distances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_template_rounds_target_face_id_fkey";
            columns: ["target_face_id"];
            isOneToOne: false;
            referencedRelation: "target_faces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_template_rounds_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "session_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      session_templates: {
        Row: {
          arrow_order: Database["public"]["Enums"]["arrow_order"];
          created_at: string;
          created_by: string | null;
          event_id: number | null;
          id: string;
          published_at: string | null;
          session_count: number;
          session_date: string;
          session_type: Database["public"]["Enums"]["session_type"];
          start_time: string | null;
          submission_mode: Database["public"]["Enums"]["submission_mode"];
          time_of_day: string | null;
          title: string;
          updated_at: string;
          venue: Database["public"]["Enums"]["venue"];
        };
        Insert: {
          arrow_order?: Database["public"]["Enums"]["arrow_order"];
          created_at?: string;
          created_by?: string | null;
          event_id?: number | null;
          id?: string;
          published_at?: string | null;
          session_count?: number;
          session_date: string;
          session_type: Database["public"]["Enums"]["session_type"];
          start_time?: string | null;
          submission_mode?: Database["public"]["Enums"]["submission_mode"];
          time_of_day?: never;
          title: string;
          updated_at?: string;
          venue: Database["public"]["Enums"]["venue"];
        };
        Update: {
          arrow_order?: Database["public"]["Enums"]["arrow_order"];
          created_at?: string;
          created_by?: string | null;
          event_id?: number | null;
          id?: string;
          published_at?: string | null;
          session_count?: number;
          session_date?: string;
          session_type?: Database["public"]["Enums"]["session_type"];
          start_time?: string | null;
          submission_mode?: Database["public"]["Enums"]["submission_mode"];
          time_of_day?: never;
          title?: string;
          updated_at?: string;
          venue?: Database["public"]["Enums"]["venue"];
        };
        Relationships: [
          {
            foreignKeyName: "session_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_templates_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      sessions: {
        Row: {
          athlete_id: string;
          category_id: number;
          completed_at: string | null;
          created_at: string;
          entry_mode: string | null;
          event_id: number;
          id: string;
          notes: string | null;
          scorer_id: string | null;
          session_date: string;
          session_type: Database["public"]["Enums"]["session_type"];
          started_at: string;
          status: Database["public"]["Enums"]["session_status"];
          template_id: string | null;
          title: string | null;
          trashed_at: string | null;
          updated_at: string;
          venue: Database["public"]["Enums"]["venue"];
          withdrawn_reason: string | null;
        };
        Insert: {
          athlete_id: string;
          category_id: number;
          completed_at?: string | null;
          created_at?: string;
          entry_mode?: string | null;
          event_id: number;
          id?: string;
          notes?: string | null;
          scorer_id?: string | null;
          session_date?: string;
          session_type: Database["public"]["Enums"]["session_type"];
          started_at?: string;
          status?: Database["public"]["Enums"]["session_status"];
          template_id?: string | null;
          title?: string | null;
          trashed_at?: string | null;
          updated_at?: string;
          venue: Database["public"]["Enums"]["venue"];
          withdrawn_reason?: string | null;
        };
        Update: {
          athlete_id?: string;
          category_id?: number;
          completed_at?: string | null;
          created_at?: string;
          entry_mode?: string | null;
          event_id?: number;
          id?: string;
          notes?: string | null;
          scorer_id?: string | null;
          session_date?: string;
          session_type?: Database["public"]["Enums"]["session_type"];
          started_at?: string;
          status?: Database["public"]["Enums"]["session_status"];
          template_id?: string | null;
          title?: string | null;
          trashed_at?: string | null;
          updated_at?: string;
          venue?: Database["public"]["Enums"]["venue"];
          withdrawn_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "athletes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_scorer_id_fkey";
            columns: ["scorer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "session_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      sync_conflicts: {
        Row: {
          arrow_id: string | null;
          detected_at: string;
          dropped_device: string | null;
          dropped_value: string;
          id: number;
          kept_device: string | null;
          kept_value: string;
          resolved_at: string | null;
          resolved_by: string | null;
          session_id: string | null;
        };
        Insert: {
          arrow_id?: string | null;
          detected_at?: string;
          dropped_device?: string | null;
          dropped_value: string;
          id?: never;
          kept_device?: string | null;
          kept_value: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          session_id?: string | null;
        };
        Update: {
          arrow_id?: string | null;
          detected_at?: string;
          dropped_device?: string | null;
          dropped_value?: string;
          id?: never;
          kept_device?: string | null;
          kept_value?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sync_conflicts_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sync_conflicts_arrow_id_fkey";
            columns: ["arrow_id"];
            isOneToOne: false;
            referencedRelation: "arrows";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sync_conflicts_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sync_conflicts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "arrow_details";
            referencedColumns: ["session_id"];
          },
          {
            foreignKeyName: "sync_conflicts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "session_summaries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sync_conflicts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      target_faces: {
        Row: {
          diameter_cm: number;
          id: number;
          is_active: boolean;
          lowest_score: number;
          name: string;
          sort_order: number;
        };
        Insert: {
          diameter_cm: number;
          id?: never;
          is_active?: boolean;
          lowest_score?: number;
          name: string;
          sort_order?: number;
        };
        Update: {
          diameter_cm?: number;
          id?: never;
          is_active?: boolean;
          lowest_score?: number;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      arrow_details: {
        Row: {
          aai_no: string | null;
          arrow_no: number | null;
          athlete_id: string | null;
          athlete_name: string | null;
          category_id: number | null;
          category_name: string | null;
          distance_id: number | null;
          end_no: number | null;
          event_id: number | null;
          event_name: string | null;
          gender: Database["public"]["Enums"]["gender"] | null;
          id: string | null;
          id_no: string | null;
          is_ten_plus_x: boolean | null;
          is_x: boolean | null;
          meters: number | null;
          points: number | null;
          round_no: number | null;
          scorer_id: string | null;
          scorer_name: string | null;
          session_date: string | null;
          session_id: string | null;
          session_type: Database["public"]["Enums"]["session_type"] | null;
          status: Database["public"]["Enums"]["session_status"] | null;
          target_face_id: number | null;
          target_face_name: string | null;
          title: string | null;
          value: string | null;
          venue: Database["public"]["Enums"]["venue"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "rounds_distance_id_fkey";
            columns: ["distance_id"];
            isOneToOne: false;
            referencedRelation: "distances";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rounds_target_face_id_fkey";
            columns: ["target_face_id"];
            isOneToOne: false;
            referencedRelation: "target_faces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "athletes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_scorer_id_fkey";
            columns: ["scorer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      session_summaries: {
        Row: {
          arrows: number | null;
          athlete_id: string | null;
          athlete_name: string | null;
          avg_arrow: number | null;
          category_id: number | null;
          category_name: string | null;
          completed_at: string | null;
          correction_count: number | null;
          distance_ids: number[] | null;
          event_id: number | null;
          event_name: string | null;
          formats: string | null;
          gender: Database["public"]["Enums"]["gender"] | null;
          id: string | null;
          id_no: string | null;
          max_points: number | null;
          miss_count: number | null;
          rounds: number | null;
          scorer_id: string | null;
          scorer_name: string | null;
          session_date: string | null;
          session_type: Database["public"]["Enums"]["session_type"] | null;
          started_at: string | null;
          status: Database["public"]["Enums"]["session_status"] | null;
          target_face_ids: number[] | null;
          template_id: string | null;
          ten_plus_x_count: number | null;
          title: string | null;
          total_points: number | null;
          venue: Database["public"]["Enums"]["venue"] | null;
          x_count: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "athletes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_scorer_id_fkey";
            columns: ["scorer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "session_templates";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      admin_reset_session: {
        Args: { p_reason: string; p_session_id: string };
        Returns: undefined;
      };
      admin_save_scores: {
        Args: { p_changes: Json; p_reason: string; p_session_id: string };
        Returns: undefined;
      };
      admin_set_session_scorer: {
        Args: { p_scorer_id: string; p_session_id: string };
        Returns: undefined;
      };
      admin_set_session_status: {
        Args: {
          p_reason: string;
          p_session_id: string;
          p_status: Database["public"]["Enums"]["session_status"];
        };
        Returns: undefined;
      };
      admin_sign_out_everywhere: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      admin_trash_template_sessions: {
        Args: { p_template_id: string };
        Returns: number;
      };
      admin_unlock_account: {
        Args: { p_login_id: string };
        Returns: undefined;
      };
      athlete_performance: {
        Args: {
          p_athlete_ids?: string[];
          p_by_week?: boolean;
          p_category_ids?: number[];
          p_distance_ids?: number[];
          p_event_ids?: number[];
          p_from?: string;
          p_genders?: Database["public"]["Enums"]["gender"][];
          p_session_types?: Database["public"]["Enums"]["session_type"][];
          p_target_face_ids?: number[];
          p_to?: string;
          p_venues?: Database["public"]["Enums"]["venue"][];
        };
        Returns: {
          arrows: number;
          athlete_id: string;
          athlete_name: string;
          avg_arrow: number;
          best_session_avg: number;
          category_name: string;
          distance_id: number;
          event_name: string;
          gender: Database["public"]["Enums"]["gender"];
          id_no: string;
          last_session_date: string;
          meters: number;
          miss_count: number;
          sessions: number;
          target_face_id: number;
          target_face_name: string;
          ten_plus_x_count: number;
          total_points: number;
          week_start: string;
          x_count: number;
        }[];
      };
      decide_correction_request: {
        Args: { p_approve: boolean; p_id: string; p_note?: string };
        Returns: undefined;
      };
      login_gate_status: {
        Args: { p_login_id: string };
        Returns: {
          attempts_left: number;
          locked_until: string;
        }[];
      };
      my_account_state: {
        Args: Record<PropertyKey, never>;
        Returns: {
          must_change_password: boolean;
        }[];
      };
      record_login_failure: {
        Args: { p_device_id?: string; p_login_id: string };
        Returns: {
          attempts_left: number;
          locked_until: string;
        }[];
      };
      record_login_success: {
        Args: { p_device_id?: string; p_login_id: string };
        Returns: undefined;
      };
      record_logout: {
        Args: { p_at?: string; p_device_id?: string };
        Returns: undefined;
      };
      request_password_reset: {
        Args: { p_login_id: string };
        Returns: undefined;
      };
      resolve_password_reset: { Args: { p_id: string }; Returns: undefined };
      resolve_sync_conflict: { Args: { p_id: number }; Returns: undefined };
      save_session_template: {
        Args: {
          p_athlete_ids: string[];
          p_coach_ids?: string[];
          p_id: string;
          p_positions?: Json;
          p_rounds: Json;
          p_session_date: string;
          p_session_type: Database["public"]["Enums"]["session_type"];
          p_setup?: Json;
          p_title: string;
          p_venue: Database["public"]["Enums"]["venue"];
        };
        Returns: string;
      };
      score_distribution: {
        Args: {
          p_athlete_ids?: string[];
          p_category_ids?: number[];
          p_distance_ids?: number[];
          p_event_ids?: number[];
          p_from?: string;
          p_genders?: Database["public"]["Enums"]["gender"][];
          p_session_types?: Database["public"]["Enums"]["session_type"][];
          p_target_face_ids?: number[];
          p_to?: string;
          p_venues?: Database["public"]["Enums"]["venue"][];
        };
        Returns: {
          arrows: number;
          athlete_id: string;
          distance_id: number;
          target_face_id: number;
          value: string;
        }[];
      };
      scorer_trashed_sessions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          trashed_at: string;
        }[];
      };
      template_standings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          arrows: number;
          athlete_name: string;
          session_id: string;
          template_id: string;
          ten_plus_x_count: number;
          total_points: number;
          x_count: number;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "scorer";
      arrow_order: "sorted" | "as_entered";
      gender: "male" | "female";
      session_status: "in_progress" | "completed" | "cancelled" | "withdrawn";
      session_type: "training" | "competition";
      submission_mode: "round_wise" | "session_wise" | "coach_chooses";
      venue: "indoor" | "outdoor";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "scorer"],
      arrow_order: ["sorted", "as_entered"],
      gender: ["male", "female"],
      session_status: ["in_progress", "completed", "cancelled", "withdrawn"],
      session_type: ["training", "competition"],
      submission_mode: ["round_wise", "session_wise", "coach_chooses"],
      venue: ["indoor", "outdoor"],
    },
  },
} as const;
