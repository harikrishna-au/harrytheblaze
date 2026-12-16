export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      communication_questions_v2: {
        Row: {
          id: string;
          section: string;
          prompt_text: string | null;
          context_audio_src: string | null;
          audio_src: string | null;
          follow_up_question: string | null;
          correct_answer: string | null;
          time_limit: number | null;
          sub_questions: Json | null;
          created_at: string;
        };
        Insert: {
          id: string;
          section: string;
          prompt_text?: string | null;
          context_audio_src?: string | null;
          audio_src?: string | null;
          follow_up_question?: string | null;
          correct_answer?: string | null;
          time_limit?: number | null;
          sub_questions?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          section?: string;
          prompt_text?: string | null;
          context_audio_src?: string | null;
          audio_src?: string | null;
          follow_up_question?: string | null;
          correct_answer?: string | null;
          time_limit?: number | null;
          sub_questions?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      communication_questions: {
        Row: {
          id: string;
          section: string;
          prompt_text: string | null;
          context_audio_src: string | null;
          audio_src: string | null;
          follow_up_question: string | null;
          correct_answer: string | null;
          time_limit: number | null;
          sub_questions: Json | null;
          created_at: string;
        };
        Insert: {
          id: string;
          section: string;
          prompt_text?: string | null;
          context_audio_src?: string | null;
          audio_src?: string | null;
          follow_up_question?: string | null;
          correct_answer?: string | null;
          time_limit?: number | null;
          sub_questions?: Json | null;
        };
        Update: {
          id?: string;
          section?: string;
          prompt_text?: string | null;
          context_audio_src?: string | null;
          audio_src?: string | null;
          follow_up_question?: string | null;
          correct_answer?: string | null;
          time_limit?: number | null;
          sub_questions?: Json | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          id: string;
          is_premium: boolean;
          plan_type: string | null;
          premium_expires_at: string | null;
          stripe_customer_id: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          id?: string;
          is_premium?: boolean;
          plan_type?: string | null;
          premium_expires_at?: string | null;
          stripe_customer_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          id?: string;
          is_premium?: boolean;
          plan_type?: string | null;
          premium_expires_at?: string | null;
          stripe_customer_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      feedback: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          college: string;
          selected_round: string;
          rating: number;
          technical_round_exp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          college: string;
          selected_round: string;
          rating: number;
          technical_round_exp: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          college?: string;
          selected_round?: string;
          rating?: number;
          technical_round_exp?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      coupon_usages: {
        Row: {
          id: string;
          coupon_code: string;
          amount: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          coupon_code: string;
          amount?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          coupon_code?: string;
          amount?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      experts: {
        Row: {
          id: string;
          name: string;
          title: string | null;
          bio: string | null;
          skills: string[] | null;
          photo_url: string | null;
          price_inr: number;
          company: string | null;
          interview_date: string | null;
          package_lpa: number | null;
          proof_url: string | null;
          email: string | null;
          google_refresh_token: string | null;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          title?: string | null;
          bio?: string | null;
          skills?: string[] | null;
          photo_url?: string | null;
          price_inr?: number;
          company?: string | null;
          interview_date?: string | null;
          package_lpa?: number | null;
          proof_url?: string | null;
          email?: string | null;
          google_refresh_token?: string | null;
          user_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          title?: string | null;
          bio?: string | null;
          skills?: string[] | null;
          photo_url?: string | null;
          price_inr?: number;
          company?: string | null;
          interview_date?: string | null;
          package_lpa?: number | null;
          proof_url?: string | null;
          email?: string | null;
          google_refresh_token?: string | null;
          user_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      availability: {
        Row: {
          id: string;
          expert_id: string | null;
          clerk_user_id: string | null;
          day_of_week: number | null;
          start_time: string;
          end_time: string;
        };
        Insert: {
          id?: string;
          expert_id?: string | null;
          day_of_week?: number | null;
          start_time: string;
          end_time: string;
        };
        Update: {
          id?: string;
          expert_id?: string | null;
          day_of_week?: number | null;
          start_time?: string;
          end_time?: string;
        };
        Relationships: [
          {
            foreignKeyName: "availability_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: {
          id: string;
          expert_id: string | null;
          user_name: string | null;
          user_email: string | null;
          message: string | null;
          date: string | null;
          start_time: string | null;
          end_time: string | null;
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          payment_amount: number | null;
          payment_verified_at: string | null;
          payment_expires_at: string | null;
          payment_failure_reason: string | null;
          refund_reference: string | null;
          refund_amount: number | null;
          refunded_at: string | null;
          cancellation_reason: string | null;
          meet_link: string | null;
          status: string;
          created_at: string;
          updated_at: string | null;
          admin_notes: string | null;
          priority: string;
          confirmed_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          meet_link_sent_at: string | null;
        };
        Insert: {
          id?: string;
          expert_id?: string | null;
          clerk_user_id?: string | null;
          user_name?: string | null;
          user_email?: string | null;
          message?: string | null;
          date?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          payment_amount?: number | null;
          payment_verified_at?: string | null;
          payment_expires_at?: string | null;
          payment_failure_reason?: string | null;
          refund_reference?: string | null;
          refund_amount?: number | null;
          refunded_at?: string | null;
          cancellation_reason?: string | null;
          meet_link?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string | null;
          admin_notes?: string | null;
          priority?: string;
          confirmed_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          meet_link_sent_at?: string | null;
        };
        Update: {
          id?: string;
          expert_id?: string | null;
          clerk_user_id?: string | null;
          user_name?: string | null;
          user_email?: string | null;
          message?: string | null;
          date?: string | null;
          start_time?: string | null;
          end_time?: string | null;
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          payment_amount?: number | null;
          payment_verified_at?: string | null;
          payment_expires_at?: string | null;
          payment_failure_reason?: string | null;
          refund_reference?: string | null;
          refund_amount?: number | null;
          refunded_at?: string | null;
          cancellation_reason?: string | null;
          meet_link?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string | null;
          admin_notes?: string | null;
          priority?: string;
          confirmed_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          meet_link_sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_expert_id_fkey";
            columns: ["expert_id"];
            isOneToOne: false;
            referencedRelation: "experts";
            referencedColumns: ["id"];
          },
        ];
      };
      booking_events: {
        Row: {
          id: string;
          booking_id: string;
          event_type: string;
          from_status: string | null;
          to_status: string | null;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          event_type: string;
          from_status?: string | null;
          to_status?: string | null;
          details?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          booking_id?: string;
          event_type?: string;
          from_status?: string | null;
          to_status?: string | null;
          details?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "booking_events_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          id: string;
          expert_id: string | null;
          sender_name: string;
          sender_email: string;
          subject: string | null;
          body: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          expert_id?: string | null;
          sender_name: string;
          sender_email: string;
          subject?: string | null;
          body: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_booked_slots: {
        Args: { p_expert_id: string; p_date: string };
        Returns: {
          start_time: string;
          end_time: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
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
    Enums: {},
  },
} as const;
