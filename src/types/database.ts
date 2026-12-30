
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "body_measurements": {
                  Row: {
                    "arm_cm": number | null,"chest_cm": number | null,"created_at": string,"hips_cm": number | null,"id": string,"measured_on": string,"thigh_cm": number | null,"updated_at": string,"user_id": string,"waist_cm": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"hips_cm"?: number | null,"id"?: string,"measured_on": string,"thigh_cm"?: number | null,"updated_at"?: string,"user_id": string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "arm_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"hips_cm"?: number | null,"id"?: string,"measured_on"?: string,"thigh_cm"?: number | null,"updated_at"?: string,"user_id"?: string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "body_measurements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mascots": {
                  Row: {
                    "description": string,"id": string,"name": string,"role": string,"sort_order": number,"unlock_level": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id": string,"name": string,"role": string,"sort_order": number,"unlock_level"?: number | null
                  }
                  Update: {
                    "description"?: string,"id"?: string,"name"?: string,"role"?: string,"sort_order"?: number,"unlock_level"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "activity_level": string | null,"birth_date": string | null,"created_at": string,"display_name": string,"gender_identity": string | null,"goal": string | null,"height_cm": number | null,"id": string,"onboarded_at": string | null,"sex": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_level"?: string | null,"birth_date"?: string | null,"created_at"?: string,"display_name": string,"gender_identity"?: string | null,"goal"?: string | null,"height_cm"?: number | null,"id": string,"onboarded_at"?: string | null,"sex"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "activity_level"?: string | null,"birth_date"?: string | null,"created_at"?: string,"display_name"?: string,"gender_identity"?: string | null,"goal"?: string | null,"height_cm"?: number | null,"id"?: string,"onboarded_at"?: string | null,"sex"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_consents": {
                  Row: {
                    "accepted_at": string,"document": string,"id": string,"user_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"document": string,"id"?: string,"user_id": string,"version": string
                  }
                  Update: {
                    "accepted_at"?: string,"document"?: string,"id"?: string,"user_id"?: string,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_consents_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_goals": {
                  Row: {
                    "calories_kcal": number | null,"carbs_g": number | null,"created_at": string,"fat_g": number | null,"id": string,"protein_g": number | null,"source": string,"updated_at": string,"user_id": string,"valid_from": string,"workouts_per_week": number
                  }
                  ComputedFields: never
                  Insert: {
                    "calories_kcal"?: number | null,"carbs_g"?: number | null,"created_at"?: string,"fat_g"?: number | null,"id"?: string,"protein_g"?: number | null,"source": string,"updated_at"?: string,"user_id": string,"valid_from": string,"workouts_per_week": number
                  }
                  Update: {
                    "calories_kcal"?: number | null,"carbs_g"?: number | null,"created_at"?: string,"fat_g"?: number | null,"id"?: string,"protein_g"?: number | null,"source"?: string,"updated_at"?: string,"user_id"?: string,"valid_from"?: string,"workouts_per_week"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_mascots": {
                  Row: {
                    "is_primary": boolean,"mascot_id": string,"unlocked_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "is_primary"?: boolean,"mascot_id": string,"unlocked_at"?: string,"user_id": string
                  }
                  Update: {
                    "is_primary"?: boolean,"mascot_id"?: string,"unlocked_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_mascots_mascot_id_fkey"
      columns: ["mascot_id"]
isOneToOne: false
      referencedRelation: "mascots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_mascots_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_preferences": {
                  Row: {
                    "buddy_tips": boolean,"created_at": string,"dietary_preferences": (string)[],"reduce_motion": boolean,"show_calories": boolean,"sounds_and_haptics": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buddy_tips"?: boolean,"created_at"?: string,"dietary_preferences"?: (string)[],"reduce_motion"?: boolean,"show_calories"?: boolean,"sounds_and_haptics"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "buddy_tips"?: boolean,"created_at"?: string,"dietary_preferences"?: (string)[],"reduce_motion"?: boolean,"show_calories"?: boolean,"sounds_and_haptics"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"water_goals": {
                  Row: {
                    "created_at": string,"goal_ml": number,"id": string,"updated_at": string,"user_id": string,"valid_from": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"goal_ml": number,"id"?: string,"updated_at"?: string,"user_id": string,"valid_from": string
                  }
                  Update: {
                    "created_at"?: string,"goal_ml"?: number,"id"?: string,"updated_at"?: string,"user_id"?: string,"valid_from"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "water_goals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "complete_onboarding":
{ Args: { "p_activity_level": string,"p_birth_date": string,"p_calories_kcal": number,"p_carbs_g": number,"p_dietary_preferences": (string)[],"p_fat_g": number,"p_gender_identity": string,"p_goal": string,"p_goals_source": string,"p_height_cm": number,"p_mascot_id": string,"p_protein_g": number,"p_sex": string,"p_timezone": string,"p_water_ml": number,"p_weight_kg": number,"p_workouts_per_week": number }; Returns: undefined
                           },
"complete_teen_onboarding":
{ Args: { "p_activity_level": string,"p_birth_date": string,"p_dietary_preferences": (string)[],"p_gender_identity": string,"p_goal": string,"p_goals_source": string,"p_mascot_id": string,"p_timezone": string,"p_water_ml": number,"p_workouts_per_week": number }; Returns: undefined
                           },
"save_goals":
{ Args: { "p_calories_kcal": number,"p_carbs_g": number,"p_fat_g": number,"p_protein_g": number,"p_source"?: string,"p_water_ml": number,"p_workouts_per_week": number }; Returns: undefined
                           },
"save_habit_goals":
{ Args: { "p_source"?: string,"p_water_ml": number,"p_workouts_per_week": number }; Returns: undefined
                           },
"set_primary_mascot":
{ Args: { "p_mascot_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
