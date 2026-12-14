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
      auction_private: {
        Row: {
          auction_id: string
          builder_id: string
          reserve_price: number
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          builder_id: string
          reserve_price: number
        }
        Update: {
          auction_id?: string
          builder_id?: string
          reserve_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "auction_private_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: true
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auction_private_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
        ]
      }
      auctions: {
        Row: {
          base_price: number
          builder_id: string
          created_at: string
          ends_at: string
          extensions: number
          id: string
          image_url: string
          increment: number
          location: string
          mode: string
          paused_remaining_ms: number | null
          project_id: string
          specs: NonNullable<Json>
          status: string
          title: string
          winner_bid_id: string | null
        }
        ComputedFields: never
        Insert: {
          base_price: number
          builder_id: string
          created_at?: string
          ends_at: string
          extensions?: number
          id?: string
          image_url: string
          increment: number
          location: string
          mode: string
          paused_remaining_ms?: number | null
          project_id: string
          specs: NonNullable<Json>
          status: string
          title: string
          winner_bid_id?: string | null
        }
        Update: {
          base_price?: number
          builder_id?: string
          created_at?: string
          ends_at?: string
          extensions?: number
          id?: string
          image_url?: string
          increment?: number
          location?: string
          mode?: string
          paused_remaining_ms?: number | null
          project_id?: string
          specs?: NonNullable<Json>
          status?: string
          title?: string
          winner_bid_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auctions_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auctions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_client_id: string | null
          actor_user_id: string | null
          builder_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_client_id?: string | null
          actor_user_id?: string | null
          builder_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_client_id?: string | null
          actor_user_id?: string | null
          builder_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_client_id_fkey"
            columns: ["actor_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_bids: {
        Row: {
          auction_id: string
          client_id: string
          max_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          client_id: string
          max_amount: number
          updated_at?: string
        }
        Update: {
          auction_id?: string
          client_id?: string
          max_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_bids_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      bids: {
        Row: {
          amount: number
          auction_id: string
          client_id: string
          client_name: string | null
          client_ref: string | null
          id: string
          is_auto: boolean
          placed_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          auction_id: string
          client_id: string
          client_name?: string | null
          client_ref?: string | null
          id?: string
          is_auto?: boolean
          placed_at?: string
        }
        Update: {
          amount?: number
          auction_id?: string
          client_id?: string
          client_name?: string | null
          client_ref?: string | null
          id?: string
          is_auto?: boolean
          placed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_invoices: {
        Row: {
          amount: number
          auction_id: string
          client_id: string
          due_at: string
          id: string
          issued_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          auction_id: string
          client_id: string
          due_at: string
          id: string
          issued_at?: string
        }
        Update: {
          amount?: number
          auction_id?: string
          client_id?: string
          due_at?: string
          id?: string
          issued_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_invoices_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: true
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      builders: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      change_orders: {
        Row: {
          builder_id: string
          cost: number
          created_at: string
          days: number
          description: string
          id: string
          project_id: string
          signed_at: string | null
          signed_by: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          builder_id: string
          cost: number
          created_at?: string
          days?: number
          description: string
          id?: string
          project_id: string
          signed_at?: string | null
          signed_by?: string | null
          status?: string
          title: string
        }
        Update: {
          builder_id?: string
          cost?: number
          created_at?: string
          days?: number
          description?: string
          id?: string
          project_id?: string
          signed_at?: string | null
          signed_by?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_orders_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          activation_code: string
          builder_id: string
          client_id: string
          created_at: string
          email: string
          emd_verified: boolean
          id: string
          is_activated: boolean
          name: string
          permissions: NonNullable<Json>
          phone: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activation_code: string
          builder_id: string
          client_id: string
          created_at?: string
          email: string
          emd_verified?: boolean
          id?: string
          is_activated?: boolean
          name: string
          permissions?: NonNullable<Json>
          phone: string
          type: string
          user_id?: string | null
        }
        Update: {
          activation_code?: string
          builder_id?: string
          client_id?: string
          created_at?: string
          email?: string
          emd_verified?: boolean
          id?: string
          is_activated?: boolean
          name?: string
          permissions?: NonNullable<Json>
          phone?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_updates: {
        Row: {
          author: string
          builder_id: string
          created_at: string
          date: string
          id: string
          notes: string
          photos: string[]
          project_id: string
          weather: string
        }
        ComputedFields: never
        Insert: {
          author: string
          builder_id: string
          created_at?: string
          date: string
          id?: string
          notes: string
          photos?: string[]
          project_id: string
          weather: string
        }
        Update: {
          author?: string
          builder_id?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          photos?: string[]
          project_id?: string
          weather?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_updates_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          builder_id: string
          id: string
          name: string
          percent: number
          planned_end: string
          planned_start: string
          position: number
          project_id: string
        }
        ComputedFields: never
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          builder_id: string
          id?: string
          name: string
          percent?: number
          planned_end: string
          planned_start: string
          position: number
          project_id: string
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          builder_id?: string
          id?: string
          name?: string
          percent?: number
          planned_end?: string
          planned_start?: string
          position?: number
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          base_budget: number
          builder_id: string
          client_id: string | null
          created_at: string
          id: string
          image_url: string | null
          kind: string
          location: string
          name: string
          passport_id: string | null
          planned_handover: string
          slug: string
          status: string
        }
        ComputedFields: never
        Insert: {
          base_budget: number
          builder_id: string
          client_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          kind: string
          location: string
          name: string
          passport_id?: string | null
          planned_handover: string
          slug: string
          status: string
        }
        Update: {
          base_budget?: number
          builder_id?: string
          client_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          location?: string
          name?: string
          passport_id?: string | null
          planned_handover?: string
          slug?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      selections: {
        Row: {
          builder_id: string
          category_id: string
          id: string
          option_id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          builder_id: string
          category_id: string
          id?: string
          option_id: string
          project_id: string
        }
        Update: {
          builder_id?: string
          category_id?: string
          id?: string
          option_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "selections_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "selections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      snag_items: {
        Row: {
          builder_id: string
          description: string
          id: string
          logged_at: string
          logged_by_client_id: string | null
          project_id: string
          resolved: boolean
          room: string
        }
        ComputedFields: never
        Insert: {
          builder_id: string
          description: string
          id?: string
          logged_at?: string
          logged_by_client_id?: string | null
          project_id: string
          resolved?: boolean
          room: string
        }
        Update: {
          builder_id?: string
          description?: string
          id?: string
          logged_at?: string
          logged_by_client_id?: string | null
          project_id?: string
          resolved?: boolean
          room?: string
        }
        Relationships: [
          {
            foreignKeyName: "snag_items_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "snag_items_logged_by_client_id_fkey"
            columns: ["logged_by_client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "snag_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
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
      [_ in never]: never
    }
    Functions: {
      can_view_auction: { Args: { _auction_id: string }; Returns: boolean }
      can_view_project: { Args: { _project_id: string }; Returns: boolean }
      control_auction: {
        Args: {
          p_action: string
          p_auction_id: string
          p_extension_ms?: number
        }
        Returns: Json
      }
      current_builder_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_client_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_bid: {
        Args: { p_amount: number; p_auction_id: string }
        Returns: Json
      }
      resolve_auto_bids: { Args: { p_auction_id: string }; Returns: undefined }
      set_auto_bid: {
        Args: { p_auction_id: string; p_max: number }
        Returns: Json
      }
    }
    Enums: {
      app_role: "builder" | "client"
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
      app_role: ["builder", "client"],
    },
  },
} as const
