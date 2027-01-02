export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      children: {
        Row: {
          age: number
          avatar_seed: string
          created_at: string
          culture: string | null
          id: string
          interests: string[]
          memory_note: string | null
          name: string
          parent_id: string
        }
        ComputedFields: never
        Insert: {
          age: number
          avatar_seed?: string
          created_at?: string
          culture?: string | null
          id?: string
          interests?: string[]
          memory_note?: string | null
          name: string
          parent_id: string
        }
        Update: {
          age?: number
          avatar_seed?: string
          created_at?: string
          culture?: string | null
          id?: string
          interests?: string[]
          memory_note?: string | null
          name?: string
          parent_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
        }
        Relationships: []
      }
      reading_progress: {
        Row: {
          child_id: string
          completed_at: string
          id: string
          parent_id: string
          questions_correct: number
          questions_total: number
          story_id: string | null
        }
        ComputedFields: never
        Insert: {
          child_id: string
          completed_at?: string
          id?: string
          parent_id?: string
          questions_correct?: number
          questions_total?: number
          story_id?: string | null
        }
        Update: {
          child_id?: string
          completed_at?: string
          id?: string
          parent_id?: string
          questions_correct?: number
          questions_total?: number
          story_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reading_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_progress_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          activities: NonNullable<Json>
          ambient_kind: string | null
          audio_url: string | null
          child_id: string
          cover_url: string | null
          created_at: string
          discussion_questions: NonNullable<Json>
          error_message: string | null
          hero: string
          id: string
          is_favorite: boolean
          language: string
          last_read_at: string | null
          length_minutes: number
          moral: string | null
          narrator: string
          pages: NonNullable<Json>
          parent_id: string
          quiz: NonNullable<Json>
          scene_urls: NonNullable<Json>
          setting: string
          status: Database["public"]["Enums"]["story_status"]
          theme: string
          title: string
        }
        ComputedFields: never
        Insert: {
          activities?: NonNullable<Json>
          ambient_kind?: string | null
          audio_url?: string | null
          child_id: string
          cover_url?: string | null
          created_at?: string
          discussion_questions?: NonNullable<Json>
          error_message?: string | null
          hero: string
          id?: string
          is_favorite?: boolean
          language?: string
          last_read_at?: string | null
          length_minutes: number
          moral?: string | null
          narrator: string
          pages?: NonNullable<Json>
          parent_id: string
          quiz?: NonNullable<Json>
          scene_urls?: NonNullable<Json>
          setting: string
          status?: Database["public"]["Enums"]["story_status"]
          theme: string
          title?: string
        }
        Update: {
          activities?: NonNullable<Json>
          ambient_kind?: string | null
          audio_url?: string | null
          child_id?: string
          cover_url?: string | null
          created_at?: string
          discussion_questions?: NonNullable<Json>
          error_message?: string | null
          hero?: string
          id?: string
          is_favorite?: boolean
          language?: string
          last_read_at?: string | null
          length_minutes?: number
          moral?: string | null
          narrator?: string
          pages?: NonNullable<Json>
          parent_id?: string
          quiz?: NonNullable<Json>
          scene_urls?: NonNullable<Json>
          setting?: string
          status?: Database["public"]["Enums"]["story_status"]
          theme?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_interval: string | null
          created_at: string
          current_period_end: string | null
          plan: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string | null
          created_at?: string
          current_period_end?: string | null
          plan?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_interval?: string | null
          created_at?: string
          current_period_end?: string | null
          plan?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      child_progress: {
        Row: {
          child_id: string | null
          parent_id: string | null
          questions_answered: number | null
          questions_correct: number | null
          stories_read: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reading_progress_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
      story_status: "generating" | "ready" | "failed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
      story_status: ["generating", "ready", "failed"],
    },
  },
} as const
