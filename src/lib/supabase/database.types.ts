// Generated from the Supabase schema (public). Regenerate after migrations:
//   npx supabase gen types typescript --project-id dwrofhxikannymizyhcu --schema public
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      categories: {
        Row: { id: string; name_ar: string; name_en: string; restaurant_id: string; seq: number; sort: number };
        ComputedFields: never;
        Insert: { id?: string; name_ar: string; name_en: string; restaurant_id: string; seq?: never; sort?: number };
        Update: { id?: string; name_ar?: string; name_en?: string; restaurant_id?: string; seq?: never; sort?: number };
        Relationships: [
          { foreignKeyName: "categories_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      dining_tables: {
        Row: { id: string; label: string; restaurant_id: string; seats: number; sort: number; token: string; zone: string };
        ComputedFields: never;
        Insert: { id?: string; label: string; restaurant_id: string; seats?: number; sort?: number; token?: string; zone?: string };
        Update: { id?: string; label?: string; restaurant_id?: string; seats?: number; sort?: number; token?: string; zone?: string };
        Relationships: [
          { foreignKeyName: "dining_tables_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      guest_sessions: {
        Row: { created_at: number; id: string; last_seen: number; name: string | null; phone: string | null; restaurant_id: string; table_id: string };
        ComputedFields: never;
        Insert: { created_at?: number; id?: string; last_seen?: number; name?: string | null; phone?: string | null; restaurant_id: string; table_id: string };
        Update: { created_at?: number; id?: string; last_seen?: number; name?: string | null; phone?: string | null; restaurant_id?: string; table_id?: string };
        Relationships: [
          { foreignKeyName: "guest_sessions_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "guest_sessions_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "dining_tables"; referencedColumns: ["id"] },
        ];
      };
      item_option_groups: {
        Row: { group_id: string; item_id: string; sort: number };
        ComputedFields: never;
        Insert: { group_id: string; item_id: string; sort?: number };
        Update: { group_id?: string; item_id?: string; sort?: number };
        Relationships: [
          { foreignKeyName: "item_option_groups_group_id_fkey"; columns: ["group_id"]; isOneToOne: false; referencedRelation: "option_groups"; referencedColumns: ["id"] },
          { foreignKeyName: "item_option_groups_item_id_fkey"; columns: ["item_id"]; isOneToOne: false; referencedRelation: "items"; referencedColumns: ["id"] },
        ];
      };
      items: {
        Row: {
          art: Json | null;
          available: boolean;
          category_id: string;
          desc_ar: string;
          desc_en: string;
          id: string;
          name_ar: string;
          name_en: string;
          photo: string | null;
          price: number;
          restaurant_id: string;
          seq: number;
          sort: number;
          tags: NonNullable<Json>;
          tint: string | null;
        };
        ComputedFields: never;
        Insert: {
          art?: Json | null;
          available?: boolean;
          category_id: string;
          desc_ar?: string;
          desc_en?: string;
          id?: string;
          name_ar: string;
          name_en: string;
          photo?: string | null;
          price: number;
          restaurant_id: string;
          seq?: never;
          sort?: number;
          tags?: NonNullable<Json>;
          tint?: string | null;
        };
        Update: {
          art?: Json | null;
          available?: boolean;
          category_id?: string;
          desc_ar?: string;
          desc_en?: string;
          id?: string;
          name_ar?: string;
          name_en?: string;
          photo?: string | null;
          price?: number;
          restaurant_id?: string;
          seq?: never;
          sort?: number;
          tags?: NonNullable<Json>;
          tint?: string | null;
        };
        Relationships: [
          { foreignKeyName: "items_category_id_fkey"; columns: ["category_id"]; isOneToOne: false; referencedRelation: "categories"; referencedColumns: ["id"] },
          { foreignKeyName: "items_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      memberships: {
        Row: { joined_at: number; restaurant_id: string; role: string; user_id: string };
        ComputedFields: never;
        Insert: { joined_at?: number; restaurant_id: string; role: string; user_id: string };
        Update: { joined_at?: number; restaurant_id?: string; role?: string; user_id?: string };
        Relationships: [
          { foreignKeyName: "memberships_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      option_groups: {
        Row: { id: string; max_choices: number; min_choices: number; name_ar: string; name_en: string; restaurant_id: string; seq: number };
        ComputedFields: never;
        Insert: { id?: string; max_choices?: number; min_choices?: number; name_ar: string; name_en: string; restaurant_id: string; seq?: never };
        Update: { id?: string; max_choices?: number; min_choices?: number; name_ar?: string; name_en?: string; restaurant_id?: string; seq?: never };
        Relationships: [
          { foreignKeyName: "option_groups_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
      options: {
        Row: { group_id: string; id: string; name_ar: string; name_en: string; price: number; seq: number; sort: number };
        ComputedFields: never;
        Insert: { group_id: string; id?: string; name_ar: string; name_en: string; price?: number; seq?: never; sort?: number };
        Update: { group_id?: string; id?: string; name_ar?: string; name_en?: string; price?: number; seq?: never; sort?: number };
        Relationships: [
          { foreignKeyName: "options_group_id_fkey"; columns: ["group_id"]; isOneToOne: false; referencedRelation: "option_groups"; referencedColumns: ["id"] },
        ];
      };
      order_events: {
        Row: { at: number; id: number; order_id: string; status: string; user_id: string | null };
        ComputedFields: never;
        Insert: { at?: number; id?: never; order_id: string; status: string; user_id?: string | null };
        Update: { at?: number; id?: never; order_id?: string; status?: string; user_id?: string | null };
        Relationships: [
          { foreignKeyName: "order_events_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
        ];
      };
      order_items: {
        Row: {
          id: string;
          item_id: string | null;
          line_total: number;
          name_ar: string;
          name_en: string;
          note: string;
          options: NonNullable<Json>;
          order_id: string;
          qty: number;
          seq: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          item_id?: string | null;
          line_total: number;
          name_ar: string;
          name_en: string;
          note?: string;
          options?: NonNullable<Json>;
          order_id: string;
          qty: number;
          seq?: never;
          unit_price: number;
        };
        Update: {
          id?: string;
          item_id?: string | null;
          line_total?: number;
          name_ar?: string;
          name_en?: string;
          note?: string;
          options?: NonNullable<Json>;
          order_id?: string;
          qty?: number;
          seq?: never;
          unit_price?: number;
        };
        Relationships: [
          { foreignKeyName: "order_items_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] },
        ];
      };
      orders: {
        Row: {
          created_at: number;
          guest_name: string | null;
          guest_phone: string | null;
          guest_session_id: string | null;
          id: string;
          note: string;
          number: number;
          paid: boolean;
          restaurant_id: string;
          service: number;
          status: string;
          subtotal: number;
          table_id: string;
          total: number;
          updated_at: number;
          vat: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: number;
          guest_name?: string | null;
          guest_phone?: string | null;
          guest_session_id?: string | null;
          id?: string;
          note?: string;
          number: number;
          paid?: boolean;
          restaurant_id: string;
          service: number;
          status: string;
          subtotal: number;
          table_id: string;
          total: number;
          updated_at?: number;
          vat: number;
        };
        Update: {
          created_at?: number;
          guest_name?: string | null;
          guest_phone?: string | null;
          guest_session_id?: string | null;
          id?: string;
          note?: string;
          number?: number;
          paid?: boolean;
          restaurant_id?: string;
          service?: number;
          status?: string;
          subtotal?: number;
          table_id?: string;
          total?: number;
          updated_at?: number;
          vat?: number;
        };
        Relationships: [
          { foreignKeyName: "orders_guest_session_id_fkey"; columns: ["guest_session_id"]; isOneToOne: false; referencedRelation: "guest_sessions"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "orders_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "dining_tables"; referencedColumns: ["id"] },
        ];
      };
      profiles: {
        Row: { created_at: number; email: string; id: string; name: string };
        ComputedFields: never;
        Insert: { created_at?: number; email: string; id: string; name?: string };
        Update: { created_at?: number; email?: string; id?: string; name?: string };
        Relationships: [];
      };
      restaurants: {
        Row: {
          arabic_digits: boolean;
          created_at: number;
          currency: string;
          default_locale: string;
          guest_identity: string;
          id: string;
          is_demo: boolean;
          approved_at: number | null;
          name_ar: string;
          name_en: string;
          service_pct: number;
          slug: string;
          tagline_ar: string;
          tagline_en: string;
          theme: NonNullable<Json>;
          timezone: string;
          vat_pct: number;
        };
        ComputedFields: never;
        Insert: {
          arabic_digits?: boolean;
          created_at?: number;
          currency?: string;
          default_locale?: string;
          guest_identity?: string;
          id?: string;
          is_demo?: boolean;
          approved_at?: number | null;
          name_ar: string;
          name_en: string;
          service_pct?: number;
          slug: string;
          tagline_ar?: string;
          tagline_en?: string;
          theme: NonNullable<Json>;
          timezone?: string;
          vat_pct?: number;
        };
        Update: {
          arabic_digits?: boolean;
          created_at?: number;
          currency?: string;
          default_locale?: string;
          guest_identity?: string;
          id?: string;
          is_demo?: boolean;
          approved_at?: number | null;
          name_ar?: string;
          name_en?: string;
          service_pct?: number;
          slug?: string;
          tagline_ar?: string;
          tagline_en?: string;
          theme?: NonNullable<Json>;
          timezone?: string;
          vat_pct?: number;
        };
        Relationships: [];
      };
      reviews: {
        Row: { comment: string; created_at: number; guest_session_id: string | null; id: string; name: string | null; rating: number; restaurant_id: string; table_id: string | null; updated_at: number };
        ComputedFields: never;
        Insert: { comment?: string; created_at?: number; guest_session_id?: string | null; id?: string; name?: string | null; rating: number; restaurant_id: string; table_id?: string | null; updated_at?: number };
        Update: { comment?: string; created_at?: number; guest_session_id?: string | null; id?: string; name?: string | null; rating?: number; restaurant_id?: string; table_id?: string | null; updated_at?: number };
        Relationships: [
          { foreignKeyName: "reviews_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "dining_tables"; referencedColumns: ["id"] },
          { foreignKeyName: "reviews_guest_session_id_fkey"; columns: ["guest_session_id"]; isOneToOne: false; referencedRelation: "guest_sessions"; referencedColumns: ["id"] },
        ];
      };
      service_requests: {
        Row: { created_at: number; id: string; kind: string; resolved_at: number | null; restaurant_id: string; status: string; table_id: string };
        ComputedFields: never;
        Insert: { created_at?: number; id?: string; kind: string; resolved_at?: number | null; restaurant_id: string; status?: string; table_id: string };
        Update: { created_at?: number; id?: string; kind?: string; resolved_at?: number | null; restaurant_id?: string; status?: string; table_id?: string };
        Relationships: [
          { foreignKeyName: "service_requests_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
          { foreignKeyName: "service_requests_table_id_fkey"; columns: ["table_id"]; isOneToOne: false; referencedRelation: "dining_tables"; referencedColumns: ["id"] },
        ];
      };
      staff_invites: {
        Row: { code: string; created_at: number; created_by: string | null; expires_at: number; label: string; restaurant_id: string; role: string };
        ComputedFields: never;
        Insert: { code?: string; created_at?: number; created_by?: string | null; expires_at: number; label?: string; restaurant_id: string; role: string };
        Update: { code?: string; created_at?: number; created_by?: string | null; expires_at?: number; label?: string; restaurant_id?: string; role?: string };
        Relationships: [
          { foreignKeyName: "staff_invites_restaurant_id_fkey"; columns: ["restaurant_id"]; isOneToOne: false; referencedRelation: "restaurants"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      accept_staff_invite: { Args: { p_code: string }; Returns: { restaurant_id: string; role: string }[] };
      create_staff_invite: { Args: { p_label: string; p_restaurant: string; p_role: string }; Returns: string };
      admin_restaurants: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string; slug: string; name_en: string; name_ar: string; created_at: number; approved_at: number | null;
          owner_name: string; owner_email: string | null; tables: number; items: number; orders: number;
        }[];
      };
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      set_restaurant_approved: { Args: { p_restaurant: string; p_approved: boolean }; Returns: string };
      create_restaurant: {
        Args: { p_menu: Json; p_name_ar: string; p_name_en: string; p_slug: string; p_tables: number; p_theme: Json };
        Returns: string;
      };
      demo_tables: {
        Args: Record<PropertyKey, never>;
        Returns: { id: string; label: string; seats: number; slug: string; token: string; zone: string }[];
      };
      guest_snapshot: { Args: { p_session: string; p_token: string }; Returns: Json };
      guest_table: { Args: { p_token: string }; Returns: Json };
      place_order: {
        Args: { p_lines: Json; p_name: string; p_note: string; p_phone: string; p_session: string; p_token: string };
        Returns: Json;
      };
      remove_staff: { Args: { p_restaurant: string; p_user: string }; Returns: string };
      request_service: { Args: { p_kind: string; p_token: string }; Returns: boolean };
      submit_review: { Args: { p_comment: string; p_rating: number; p_session: string; p_token: string }; Returns: string };
      reset_demo: { Args: { p_restaurant: string }; Returns: boolean };
      resolve_request: { Args: { p_request: string }; Returns: string };
      restaurant_analytics: { Args: { p_restaurant: string }; Returns: Json };
      revoke_staff_invite: { Args: { p_code: string }; Returns: boolean };
      set_item_available: { Args: { p_available: boolean; p_item: string }; Returns: string };
      set_order_status: { Args: { p_order: string; p_status: string }; Returns: string };
      settle_table: { Args: { p_table: string }; Returns: string };
      staff_invite_info: {
        Args: { p_code: string };
        Returns: { label: string; name_ar: string; name_en: string; restaurant_id: string; role: string }[];
      };
      staff_members: {
        Args: { p_restaurant: string };
        Returns: { anonymous: boolean; email: string; joined_at: number; name: string; role: string; user_id: string }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
