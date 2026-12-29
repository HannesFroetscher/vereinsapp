export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          area: string
          at: string
          details: NonNullable<Json>
          id: number
          ref_id: string | null
          search: string | null
          summary: string
          user_id: string | null
          user_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          area: string
          at?: string
          details?: NonNullable<Json>
          id?: never
          ref_id?: string | null
          search?: never
          summary: string
          user_id?: string | null
          user_name?: string
        }
        Update: {
          action?: string
          area?: string
          at?: string
          details?: NonNullable<Json>
          id?: never
          ref_id?: string | null
          search?: never
          summary?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          event_id: string
          player_id: string
          status: Database['public']['Enums']['attendance_status']
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          event_id: string
          player_id: string
          status: Database['public']['Enums']['attendance_status']
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          event_id?: string
          player_id?: string
          status?: Database['public']['Enums']['attendance_status']
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'attendance_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attendance_player_id_fkey'
            columns: ['player_id']
            isOneToOne: false
            referencedRelation: 'player_attendance_stats'
            referencedColumns: ['player_id']
          },
          {
            foreignKeyName: 'attendance_player_id_fkey'
            columns: ['player_id']
            isOneToOne: false
            referencedRelation: 'players'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'attendance_updated_by_fkey'
            columns: ['updated_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      bus_trips: {
        Row: {
          bus_id: string
          club_event_id: string | null
          created_at: string
          created_by: string | null
          depart_at: string
          event_id: string | null
          id: string
          note: string | null
          return_at: string
        }
        ComputedFields: never
        Insert: {
          bus_id: string
          club_event_id?: string | null
          created_at?: string
          created_by?: string | null
          depart_at: string
          event_id?: string | null
          id?: string
          note?: string | null
          return_at: string
        }
        Update: {
          bus_id?: string
          club_event_id?: string | null
          created_at?: string
          created_by?: string | null
          depart_at?: string
          event_id?: string | null
          id?: string
          note?: string | null
          return_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'bus_trips_bus_id_fkey'
            columns: ['bus_id']
            isOneToOne: false
            referencedRelation: 'buses'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'bus_trips_club_event_id_fkey'
            columns: ['club_event_id']
            isOneToOne: false
            referencedRelation: 'club_events'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'bus_trips_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
        ]
      }
      buses: {
        Row: {
          id: string
          name: string
          seats: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          seats?: number | null
          sort_order?: number
        }
        Update: {
          id?: string
          name?: string
          seats?: number | null
          sort_order?: number
        }
        Relationships: []
      }
      camera_reservations: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          note?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'camera_reservations_event_id_fkey'
            columns: ['event_id']
            isOneToOne: true
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
        ]
      }
      club_documents: {
        Row: {
          created_at: string
          created_by: string | null
          file_path: string | null
          file_type: string | null
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      club_event_response_log: {
        Row: {
          changed_at: string
          event_id: string
          id: number
          new_status: string | null
          old_status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          event_id: string
          id?: never
          new_status?: string | null
          old_status?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string
          event_id?: string
          id?: never
          new_status?: string | null
          old_status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'club_event_response_log_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'club_events'
            referencedColumns: ['id']
          },
        ]
      }
      club_event_responses: {
        Row: {
          event_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          status: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          event_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'club_event_responses_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'club_events'
            referencedColumns: ['id']
          },
        ]
      }
      club_events: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          important: boolean
          kind: Database['public']['Enums']['club_event_kind']
          location: string | null
          note: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          important?: boolean
          kind?: Database['public']['Enums']['club_event_kind']
          location?: string | null
          note?: string | null
          starts_at: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          important?: boolean
          kind?: Database['public']['Enums']['club_event_kind']
          location?: string | null
          note?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          goals_against: number | null
          goals_for: number | null
          id: string
          is_home: boolean | null
          location: string | null
          note: string | null
          opponent: string | null
          report: string | null
          report_updated_at: string | null
          report_updated_by: string | null
          series_id: string | null
          starts_at: string
          team_id: string
          type: Database['public']['Enums']['event_type']
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          is_home?: boolean | null
          location?: string | null
          note?: string | null
          opponent?: string | null
          report?: string | null
          report_updated_at?: string | null
          report_updated_by?: string | null
          series_id?: string | null
          starts_at: string
          team_id: string
          type: Database['public']['Enums']['event_type']
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          goals_against?: number | null
          goals_for?: number | null
          id?: string
          is_home?: boolean | null
          location?: string | null
          note?: string | null
          opponent?: string | null
          report?: string | null
          report_updated_at?: string | null
          report_updated_by?: string | null
          series_id?: string | null
          starts_at?: string
          team_id?: string
          type?: Database['public']['Enums']['event_type']
        }
        Relationships: [
          {
            foreignKeyName: 'events_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'events_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          done: boolean
          id: string
          message: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          id?: string
          message: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          done?: boolean
          id?: string
          message?: string
          user_id?: string | null
        }
        Relationships: []
      }
      field_bookings: {
        Row: {
          cabin: string | null
          cabin_guest: string | null
          created_at: string
          created_by: string | null
          date: string
          end_time: string
          event_id: string | null
          field_id: string
          id: string
          is_request: boolean
          kind: Database['public']['Enums']['booking_kind']
          note: string | null
          start_time: string
          team_id: string | null
          with_buffer: boolean
        }
        ComputedFields: never
        Insert: {
          cabin?: string | null
          cabin_guest?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          end_time: string
          event_id?: string | null
          field_id: string
          id?: string
          is_request?: boolean
          kind?: Database['public']['Enums']['booking_kind']
          note?: string | null
          start_time: string
          team_id?: string | null
          with_buffer?: boolean
        }
        Update: {
          cabin?: string | null
          cabin_guest?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          end_time?: string
          event_id?: string | null
          field_id?: string
          id?: string
          is_request?: boolean
          kind?: Database['public']['Enums']['booking_kind']
          note?: string | null
          start_time?: string
          team_id?: string | null
          with_buffer?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'field_bookings_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'field_bookings_field_id_fkey'
            columns: ['field_id']
            isOneToOne: false
            referencedRelation: 'fields'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'field_bookings_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
        ]
      }
      field_open_weeks: {
        Row: {
          opened_at: string
          opened_by: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          opened_at?: string
          opened_by?: string | null
          week_start: string
        }
        Update: {
          opened_at?: string
          opened_by?: string | null
          week_start?: string
        }
        Relationships: []
      }
      field_unavailable: {
        Row: {
          date: string
          field_id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          date: string
          field_id: string
          note?: string | null
        }
        Update: {
          date?: string
          field_id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'field_unavailable_field_id_fkey'
            columns: ['field_id']
            isOneToOne: false
            referencedRelation: 'fields'
            referencedColumns: ['id']
          },
        ]
      }
      fields: {
        Row: {
          full_field_key: string | null
          id: string
          name: string
          priority: number
          short_name: string
          sort_order: number
          surface: string
          venue_id: string
        }
        ComputedFields: never
        Insert: {
          full_field_key?: string | null
          id?: string
          name: string
          priority?: number
          short_name: string
          sort_order?: number
          surface?: string
          venue_id: string
        }
        Update: {
          full_field_key?: string | null
          id?: string
          name?: string
          priority?: number
          short_name?: string
          sort_order?: number
          surface?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'fields_venue_id_fkey'
            columns: ['venue_id']
            isOneToOne: false
            referencedRelation: 'venues'
            referencedColumns: ['id']
          },
        ]
      }
      game_report_summaries: {
        Row: {
          created_at: string
          created_by: string | null
          model: string
          summary: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          model: string
          summary: string
          week_start: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          model?: string
          summary?: string
          week_start?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          link: string | null
          profile_id: string
          read_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          profile_id: string
          read_at?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          profile_id?: string
          read_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      player_notes: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          player_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          player_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          player_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'player_notes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'player_notes_player_id_fkey'
            columns: ['player_id']
            isOneToOne: false
            referencedRelation: 'player_attendance_stats'
            referencedColumns: ['player_id']
          },
          {
            foreignKeyName: 'player_notes_player_id_fkey'
            columns: ['player_id']
            isOneToOne: false
            referencedRelation: 'players'
            referencedColumns: ['id']
          },
        ]
      }
      players: {
        Row: {
          birth_date: string | null
          captain_role: string | null
          created_at: string
          first_name: string
          home_club: string
          id: string
          is_active: boolean
          last_name: string
          squad_role: Database['public']['Enums']['squad_role']
          team_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          captain_role?: string | null
          created_at?: string
          first_name: string
          home_club?: string
          id?: string
          is_active?: boolean
          last_name: string
          squad_role?: Database['public']['Enums']['squad_role']
          team_id: string
        }
        Update: {
          birth_date?: string | null
          captain_role?: string | null
          created_at?: string
          first_name?: string
          home_club?: string
          id?: string
          is_active?: boolean
          last_name?: string
          squad_role?: Database['public']['Enums']['squad_role']
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'players_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          role: Database['public']['Enums']['app_role']
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          role?: Database['public']['Enums']['app_role']
          username?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          role?: Database['public']['Enums']['app_role']
          username?: string | null
        }
        Relationships: []
      }
      seasons: {
        Row: {
          ends_on: string
          id: string
          is_current: boolean
          name: string
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          ends_on: string
          id?: string
          is_current?: boolean
          name: string
          starts_on: string
        }
        Update: {
          ends_on?: string
          id?: string
          is_current?: boolean
          name?: string
          starts_on?: string
        }
        Relationships: []
      }
      team_trainers: {
        Row: {
          profile_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          profile_id: string
          team_id: string
        }
        Update: {
          profile_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'team_trainers_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'team_trainers_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
        ]
      }
      team_training_slots: {
        Row: {
          cabin_auto: boolean
          created_at: string
          end_time: string
          id: string
          season_id: string
          start_time: string
          team_id: string
          venue_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          cabin_auto?: boolean
          created_at?: string
          end_time: string
          id?: string
          season_id: string
          start_time: string
          team_id: string
          venue_id: string
          weekday: number
        }
        Update: {
          cabin_auto?: boolean
          created_at?: string
          end_time?: string
          id?: string
          season_id?: string
          start_time?: string
          team_id?: string
          venue_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: 'team_training_slots_season_id_fkey'
            columns: ['season_id']
            isOneToOne: false
            referencedRelation: 'seasons'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'team_training_slots_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'team_training_slots_venue_id_fkey'
            columns: ['venue_id']
            isOneToOne: false
            referencedRelation: 'venues'
            referencedColumns: ['id']
          },
        ]
      }
      teams: {
        Row: {
          color: string | null
          field_need: string
          id: string
          name: string
          season_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          field_need?: string
          id?: string
          name: string
          season_id: string
          sort_order?: number
        }
        Update: {
          color?: string | null
          field_need?: string
          id?: string
          name?: string
          season_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: 'teams_season_id_fkey'
            columns: ['season_id']
            isOneToOne: false
            referencedRelation: 'seasons'
            referencedColumns: ['id']
          },
        ]
      }
      trainer_details: {
        Row: {
          address: string | null
          birth_date: string | null
          email: string | null
          notes: string | null
          phone: string | null
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          birth_date?: string | null
          email?: string | null
          notes?: string | null
          phone?: string | null
          profile_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          email?: string | null
          notes?: string | null
          phone?: string | null
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'trainer_details_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      trainer_history: {
        Row: {
          club: string | null
          created_at: string
          function: string | null
          id: string
          note: string | null
          period: string
          profile_id: string
          team: string | null
        }
        ComputedFields: never
        Insert: {
          club?: string | null
          created_at?: string
          function?: string | null
          id?: string
          note?: string | null
          period: string
          profile_id: string
          team?: string | null
        }
        Update: {
          club?: string | null
          created_at?: string
          function?: string | null
          id?: string
          note?: string | null
          period?: string
          profile_id?: string
          team?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'trainer_history_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      trainer_licenses: {
        Row: {
          created_at: string
          id: string
          issued_on: string | null
          name: string
          note: string | null
          number: string | null
          profile_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          issued_on?: string | null
          name: string
          note?: string | null
          number?: string | null
          profile_id: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          issued_on?: string | null
          name?: string
          note?: string | null
          number?: string | null
          profile_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'trainer_licenses_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      training_units: {
        Row: {
          category: string
          coaching: string | null
          created_at: string
          created_by: string | null
          file_path: string | null
          file_type: string | null
          id: string
          material: string | null
          players: string | null
          principles: string | null
          procedure: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          coaching?: string | null
          created_at?: string
          created_by?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          material?: string | null
          players?: string | null
          principles?: string | null
          procedure?: string | null
          title: string
        }
        Update: {
          category?: string
          coaching?: string | null
          created_at?: string
          created_by?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          material?: string | null
          players?: string | null
          principles?: string | null
          procedure?: string | null
          title?: string
        }
        Relationships: []
      }
      venues: {
        Row: {
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
    }
    Views: {
      player_attendance_stats: {
        Row: {
          events_total: number
          excused: number
          player_id: string
          present: number
          present_pct: number | null
          season_id: string
          team_id: string
          unexcused: number
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: 'players_team_id_fkey'
            columns: ['team_id']
            isOneToOne: false
            referencedRelation: 'teams'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'teams_season_id_fkey'
            columns: ['season_id']
            isOneToOne: false
            referencedRelation: 'seasons'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Functions: {
      activity_diff: { Args: { n: Json; o: Json; tbl: string }; Returns: Json }
      activity_event: { Args: { p_event: string }; Returns: string }
      activity_field: { Args: { p_field: string }; Returns: string }
      activity_label: { Args: { r: Json; tbl: string }; Returns: string }
      activity_player: { Args: { p_player: string }; Returns: string }
      activity_profile: { Args: { p_profile: string }; Returns: string }
      activity_time: { Args: { ts: string }; Returns: string }
      activity_value: { Args: { key: string; v: string }; Returns: string }
      booking_from: { Args: { p_buffer: boolean; p_start: string }; Returns: string }
      camera_conflict: { Args: { p_event_id: string }; Returns: string }
      camera_range: { Args: { p_event_id: string }; Returns: unknown }
      change_event_field: {
        Args: { p_event_id: string; p_field_id: string; p_whole_field?: boolean }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_trainer_of: { Args: { p_team_id: string }; Returns: boolean }
      link_unlinked_bookings: { Args: Record<PropertyKey, never>; Returns: number }
      pick_team_color: {
        Args: { p_name: string; p_season_id: string; p_team_id: string }
        Returns: string
      }
      set_current_season: { Args: { p_season_id: string }; Returns: undefined }
      set_team_color: { Args: { p_color: string; p_team_id: string }; Returns: undefined }
      team_color_for_name: { Args: { p_name: string }; Returns: string }
      team_of_player: { Args: { p_player_id: string }; Returns: string }
      write_activity: {
        Args: {
          p_action: string
          p_area: string
          p_details?: Json
          p_ref?: string
          p_summary: string
          p_user: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: 'trainer' | 'admin' | 'co_trainer' | 'betreuer'
      attendance_status: 'anwesend' | 'entschuldigt' | 'unentschuldigt'
      booking_kind: 'training' | 'spiel' | 'sperre' | 'sonstiges'
      club_event_kind: 'sitzung' | 'fortbildung' | 'veranstaltung' | 'sonstiges'
      event_type:
        | 'training'
        | 'meisterschaft'
        | 'freundschaftsspiel'
        | 'turnier'
        | 'hallentraining'
        | 'mannschaftstag'
        | 'sonstiges'
      squad_role: 'spieler' | 'co_trainer' | 'betreuer'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ['trainer', 'admin', 'co_trainer', 'betreuer'],
      attendance_status: ['anwesend', 'entschuldigt', 'unentschuldigt'],
      booking_kind: ['training', 'spiel', 'sperre', 'sonstiges'],
      club_event_kind: ['sitzung', 'fortbildung', 'veranstaltung', 'sonstiges'],
      event_type: [
        'training',
        'meisterschaft',
        'freundschaftsspiel',
        'turnier',
        'hallentraining',
        'mannschaftstag',
        'sonstiges',
      ],
      squad_role: ['spieler', 'co_trainer', 'betreuer'],
    },
  },
} as const
