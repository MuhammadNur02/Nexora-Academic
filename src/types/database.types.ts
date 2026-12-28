export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      academic_periods: {
        Row: {
          academic_year: string
          code: string
          created_at: string
          edom_open: boolean
          end_date: string
          id: string
          is_active: boolean
          krs_close_at: string
          krs_open_at: string
          name: string
          semester: Database["public"]["Enums"]["semester_type"]
          start_date: string
        }
        Insert: {
          academic_year: string
          code: string
          created_at?: string
          edom_open?: boolean
          end_date: string
          id?: string
          is_active?: boolean
          krs_close_at: string
          krs_open_at: string
          name: string
          semester: Database["public"]["Enums"]["semester_type"]
          start_date: string
        }
        Update: {
          academic_year?: string
          code?: string
          created_at?: string
          edom_open?: boolean
          end_date?: string
          id?: string
          is_active?: boolean
          krs_close_at?: string
          krs_open_at?: string
          name?: string
          semester?: Database["public"]["Enums"]["semester_type"]
          start_date?: string
        }
        Relationships: []
      }
      academic_settings: {
        Row: {
          default_max_credits: number
          edom_min_responses: number
          exam_min_attendance: number
          id: boolean
          updated_at: string
        }
        Insert: {
          default_max_credits?: number
          edom_min_responses?: number
          exam_min_attendance?: number
          id?: boolean
          updated_at?: string
        }
        Update: {
          default_max_credits?: number
          edom_min_responses?: number
          exam_min_attendance?: number
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      advising_sessions: {
        Row: {
          advisor_id: string
          created_at: string
          duration_minutes: number
          id: string
          location: string
          note: string | null
          starts_at: string
          student_id: string | null
        }
        Insert: {
          advisor_id?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          location: string
          note?: string | null
          starts_at: string
          student_id?: string | null
        }
        Update: {
          advisor_id?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          location?: string
          note?: string | null
          starts_at?: string
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advising_sessions_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advising_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_reads: {
        Row: {
          announcement_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          announcement_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcement_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          audience: string
          author_id: string
          body: string
          class_id: string | null
          created_at: string
          id: string
          is_pinned: boolean
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          audience?: string
          author_id: string
          body: string
          class_id?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          author_id?: string
          body?: string
          class_id?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      app_errors: {
        Row: {
          created_at: string
          digest: string | null
          id: number
          kind: string
          message: string
          method: string | null
          path: string | null
          stack: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          digest?: string | null
          id?: never
          kind: string
          message: string
          method?: string | null
          path?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          digest?: string | null
          id?: never
          kind?: string
          message?: string
          method?: string | null
          path?: string | null
          stack?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_errors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          allow_late: boolean
          allowed_extensions: string[]
          class_id: string
          created_at: string
          created_by: string
          due_at: string
          id: string
          instructions: string
          is_published: boolean
          max_file_mb: number
          max_score: number
          meeting_number: number | null
          title: string
          updated_at: string
          weight: number
        }
        Insert: {
          allow_late?: boolean
          allowed_extensions?: string[]
          class_id: string
          created_at?: string
          created_by: string
          due_at: string
          id?: string
          instructions: string
          is_published?: boolean
          max_file_mb?: number
          max_score?: number
          meeting_number?: number | null
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          allow_late?: boolean
          allowed_extensions?: string[]
          class_id?: string
          created_at?: string
          created_by?: string
          due_at?: string
          id?: string
          instructions?: string
          is_published?: boolean
          max_file_mb?: number
          max_score?: number
          meeting_number?: number | null
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_attempts: {
        Row: {
          created_at: string
          id: number
          success: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          success: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          success?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          checked_in_at: string | null
          id: string
          method: Database["public"]["Enums"]["attendance_method"]
          note: string | null
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          checked_in_at?: string | null
          id?: string
          method: Database["public"]["Enums"]["attendance_method"]
          note?: string | null
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          checked_in_at?: string | null
          id?: string
          method?: Database["public"]["Enums"]["attendance_method"]
          note?: string | null
          session_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_sessions: {
        Row: {
          class_id: string
          closed_at: string | null
          created_at: string
          expires_at: string
          id: string
          meeting_number: number
          opened_at: string
          opened_by: string
          token: string
          topic: string | null
        }
        Insert: {
          class_id: string
          closed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          meeting_number: number
          opened_at?: string
          opened_by: string
          token: string
          topic?: string | null
        }
        Update: {
          class_id?: string
          closed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          meeting_number?: number
          opened_at?: string
          opened_by?: string
          token?: string
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_sessions_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_sessions_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: number
          payload: Json | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: never
          payload?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: never
          payload?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          category: Database["public"]["Enums"]["calendar_category"]
          created_at: string
          created_by: string | null
          description: string
          ends_on: string
          id: string
          starts_on: string
          title: string
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["calendar_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          ends_on: string
          id?: string
          starts_on: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["calendar_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          ends_on?: string
          id?: string
          starts_on?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      course_classes: {
        Row: {
          capacity: number
          class_name: string
          course_id: string
          created_at: string
          day: Database["public"]["Enums"]["day_of_week"]
          end_time: string
          id: string
          lecturer_id: string
          period_id: string
          room: string
          start_time: string
          updated_at: string
          weight_assignment: number
          weight_attendance: number
          weight_final: number
          weight_mid: number
        }
        Insert: {
          capacity?: number
          class_name: string
          course_id: string
          created_at?: string
          day: Database["public"]["Enums"]["day_of_week"]
          end_time: string
          id?: string
          lecturer_id: string
          period_id: string
          room: string
          start_time: string
          updated_at?: string
          weight_assignment?: number
          weight_attendance?: number
          weight_final?: number
          weight_mid?: number
        }
        Update: {
          capacity?: number
          class_name?: string
          course_id?: string
          created_at?: string
          day?: Database["public"]["Enums"]["day_of_week"]
          end_time?: string
          id?: string
          lecturer_id?: string
          period_id?: string
          room?: string
          start_time?: string
          updated_at?: string
          weight_assignment?: number
          weight_attendance?: number
          weight_final?: number
          weight_mid?: number
        }
        Relationships: [
          {
            foreignKeyName: "course_classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_lecturer_id_fkey"
            columns: ["lecturer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "academic_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "v_student_semester_gpa"
            referencedColumns: ["period_id"]
          },
        ]
      }
      courses: {
        Row: {
          code: string
          created_at: string
          credits: number
          description: string | null
          id: string
          name: string
          recommended_semester: number | null
          study_program_id: string
          syllabus: Json
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          credits: number
          description?: string | null
          id?: string
          name: string
          recommended_semester?: number | null
          study_program_id: string
          syllabus?: Json
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          credits?: number
          description?: string | null
          id?: string
          name?: string
          recommended_semester?: number | null
          study_program_id?: string
          syllabus?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_study_program_id_fkey"
            columns: ["study_program_id"]
            isOneToOne: false
            referencedRelation: "study_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_limits: {
        Row: {
          max_credits: number
          min_ips: number
        }
        Insert: {
          max_credits: number
          min_ips: number
        }
        Update: {
          max_credits?: number
          min_ips?: number
        }
        Relationships: []
      }
      edom_answers: {
        Row: {
          question_id: number
          response_id: string
          score: number
        }
        Insert: {
          question_id: number
          response_id: string
          score: number
        }
        Update: {
          question_id?: number
          response_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "edom_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "edom_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edom_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "edom_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      edom_questions: {
        Row: {
          active: boolean
          category: string
          id: number
          position: number
          text: string
        }
        Insert: {
          active?: boolean
          category: string
          id?: never
          position: number
          text: string
        }
        Update: {
          active?: boolean
          category?: string
          id?: never
          position?: number
          text?: string
        }
        Relationships: []
      }
      edom_responses: {
        Row: {
          class_id: string
          comment: string | null
          id: string
          student_id: string
          submitted_at: string
        }
        Insert: {
          class_id: string
          comment?: string | null
          id?: string
          student_id: string
          submitted_at?: string
        }
        Update: {
          class_id?: string
          comment?: string | null
          id?: string
          student_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edom_responses_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edom_responses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          class_id: string
          enrolled_at: string
          id: string
          krs_id: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
        }
        Insert: {
          class_id: string
          enrolled_at?: string
          id?: string
          krs_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
        }
        Update: {
          class_id?: string
          enrolled_at?: string
          id?: string
          krs_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_krs_id_fkey"
            columns: ["krs_id"]
            isOneToOne: false
            referencedRelation: "krs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faculties: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      forum_posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          is_answer: boolean
          thread_id: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_answer?: boolean
          thread_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_answer?: boolean
          thread_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_posts_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_threads: {
        Row: {
          author_id: string
          body: string
          class_id: string
          created_at: string
          has_answer: boolean
          id: string
          is_pinned: boolean
          last_activity_at: string
          meeting_number: number | null
          reply_count: number
          title: string
          updated_at: string
        }
        Insert: {
          author_id: string
          body: string
          class_id: string
          created_at?: string
          has_answer?: boolean
          id?: string
          is_pinned?: boolean
          last_activity_at?: string
          meeting_number?: number | null
          reply_count?: number
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          class_id?: string
          created_at?: string
          has_answer?: boolean
          id?: string
          is_pinned?: boolean
          last_activity_at?: string
          meeting_number?: number | null
          reply_count?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_threads_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_threads_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_scale: {
        Row: {
          letter: string
          min_score: number
          point: number
        }
        Insert: {
          letter: string
          min_score: number
          point: number
        }
        Update: {
          letter?: string
          min_score?: number
          point?: number
        }
        Relationships: []
      }
      grades: {
        Row: {
          assignment_override: boolean
          assignment_score: number | null
          attendance_score: number | null
          enrollment_id: string
          final_score: number | null
          finalized_at: string | null
          grade_point: number | null
          id: string
          is_finalized: boolean
          letter: string | null
          mid_score: number | null
          total_score: number | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assignment_override?: boolean
          assignment_score?: number | null
          attendance_score?: number | null
          enrollment_id: string
          final_score?: number | null
          finalized_at?: string | null
          grade_point?: number | null
          id?: string
          is_finalized?: boolean
          letter?: string | null
          mid_score?: number | null
          total_score?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assignment_override?: boolean
          assignment_score?: number | null
          attendance_score?: number | null
          enrollment_id?: string
          final_score?: number | null
          finalized_at?: string | null
          grade_point?: number | null
          id?: string
          is_finalized?: boolean
          letter?: string | null
          mid_score?: number | null
          total_score?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grades_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: true
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      krs: {
        Row: {
          created_at: string
          id: string
          max_credits: number
          period_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["krs_status"]
          student_id: string
          submitted_at: string | null
          total_credits: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          max_credits?: number
          period_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["krs_status"]
          student_id: string
          submitted_at?: string | null
          total_credits?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          max_credits?: number
          period_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["krs_status"]
          student_id?: string
          submitted_at?: string | null
          total_credits?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "krs_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "academic_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "krs_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "v_student_semester_gpa"
            referencedColumns: ["period_id"]
          },
          {
            foreignKeyName: "krs_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "krs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      krs_items: {
        Row: {
          class_id: string
          created_at: string
          id: string
          krs_id: string
        }
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          krs_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          krs_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "krs_items_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "krs_items_krs_id_fkey"
            columns: ["krs_id"]
            isOneToOne: false
            referencedRelation: "krs"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          class_id: string
          created_at: string
          description: string | null
          external_url: string | null
          file_name: string | null
          file_size: number | null
          id: string
          meeting_number: number
          mime_type: string | null
          sort_order: number
          storage_path: string | null
          title: string
          type: Database["public"]["Enums"]["material_type"]
          updated_at: string
          uploaded_by: string
        }
        Insert: {
          class_id: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          meeting_number: number
          mime_type?: string | null
          sort_order?: number
          storage_path?: string | null
          title: string
          type: Database["public"]["Enums"]["material_type"]
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          meeting_number?: number
          mime_type?: string | null
          sort_order?: number
          storage_path?: string | null
          title?: string
          type?: Database["public"]["Enums"]["material_type"]
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "materials_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          disabled: string[]
          email_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          disabled?: string[]
          email_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          disabled?: string[]
          email_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          address: string | null
          birth_date: string | null
          birth_place: string | null
          gender: string | null
          nik: string | null
          religion: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          birth_date?: string | null
          birth_place?: string | null
          gender?: string | null
          nik?: string | null
          religion?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          birth_place?: string | null
          gender?: string | null
          nik?: string | null
          religion?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          advisor_id: string | null
          avatar_url: string | null
          created_at: string
          current_semester: number | null
          email: string
          entry_year: number | null
          full_name: string
          id: string
          nickname: string | null
          nidn: string | null
          nim: string | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          study_program_id: string | null
          updated_at: string
        }
        Insert: {
          advisor_id?: string | null
          avatar_url?: string | null
          created_at?: string
          current_semester?: number | null
          email: string
          entry_year?: number | null
          full_name: string
          id: string
          nickname?: string | null
          nidn?: string | null
          nim?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          study_program_id?: string | null
          updated_at?: string
        }
        Update: {
          advisor_id?: string | null
          avatar_url?: string | null
          created_at?: string
          current_semester?: number | null
          email?: string
          entry_year?: number | null
          full_name?: string
          id?: string
          nickname?: string | null
          nidn?: string | null
          nim?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          study_program_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_study_program_id_fkey"
            columns: ["study_program_id"]
            isOneToOne: false
            referencedRelation: "study_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_answer_keys: {
        Row: {
          correct_index: number
          question_id: string
        }
        Insert: {
          correct_index: number
          question_id: string
        }
        Update: {
          correct_index?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answer_keys_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_answers: {
        Row: {
          attempt_id: string
          choice: number | null
          essay: string | null
          feedback: string | null
          points_awarded: number | null
          question_id: string
          updated_at: string
        }
        Insert: {
          attempt_id: string
          choice?: number | null
          essay?: string | null
          feedback?: string | null
          points_awarded?: number | null
          question_id: string
          updated_at?: string
        }
        Update: {
          attempt_id?: string
          choice?: number | null
          essay?: string | null
          feedback?: string | null
          points_awarded?: number | null
          question_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          deadline_at: string
          focus_lost: number
          id: string
          max_score: number | null
          needs_grading: boolean
          question_order: string[]
          quiz_id: string
          score: number | null
          started_at: string
          status: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at: string | null
        }
        Insert: {
          deadline_at: string
          focus_lost?: number
          id?: string
          max_score?: number | null
          needs_grading?: boolean
          question_order: string[]
          quiz_id: string
          score?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id: string
          submitted_at?: string | null
        }
        Update: {
          deadline_at?: string
          focus_lost?: number
          id?: string
          max_score?: number | null
          needs_grading?: boolean
          question_order?: string[]
          quiz_id?: string
          score?: number | null
          started_at?: string
          status?: Database["public"]["Enums"]["attempt_status"]
          student_id?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["question_kind"]
          options: string[]
          points: number
          position: number
          prompt: string
          quiz_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["question_kind"]
          options?: string[]
          points?: number
          position: number
          prompt: string
          quiz_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["question_kind"]
          options?: string[]
          points?: number
          position?: number
          prompt?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          class_id: string
          closes_at: string
          created_at: string
          created_by: string
          description: string
          duration_minutes: number
          id: string
          is_published: boolean
          kind: Database["public"]["Enums"]["quiz_kind"]
          opens_at: string
          show_score: boolean
          shuffle_questions: boolean
          title: string
          updated_at: string
        }
        Insert: {
          class_id: string
          closes_at: string
          created_at?: string
          created_by: string
          description?: string
          duration_minutes: number
          id?: string
          is_published?: boolean
          kind?: Database["public"]["Enums"]["quiz_kind"]
          opens_at: string
          show_score?: boolean
          shuffle_questions?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          closes_at?: string
          created_at?: string
          created_by?: string
          description?: string
          duration_minutes?: number
          id?: string
          is_published?: boolean
          kind?: Database["public"]["Enums"]["quiz_kind"]
          opens_at?: string
          show_score?: boolean
          shuffle_questions?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quizzes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_programs: {
        Row: {
          code: string
          created_at: string
          degree: string
          faculty_id: string
          id: string
          name: string
          total_credits: number
        }
        Insert: {
          code: string
          created_at?: string
          degree: string
          faculty_id: string
          id?: string
          name: string
          total_credits?: number
        }
        Update: {
          code?: string
          created_at?: string
          degree?: string
          faculty_id?: string
          id?: string
          name?: string
          total_credits?: number
        }
        Relationships: [
          {
            foreignKeyName: "study_programs_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          assignment_id: string
          attempt: number
          feedback: string | null
          file_name: string
          file_size: number
          graded_at: string | null
          graded_by: string | null
          id: string
          mime_type: string
          note: string | null
          score: number | null
          status: Database["public"]["Enums"]["submission_status"]
          storage_path: string
          student_id: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          assignment_id: string
          attempt?: number
          feedback?: string | null
          file_name: string
          file_size: number
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          mime_type: string
          note?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["submission_status"]
          storage_path: string
          student_id: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          assignment_id?: string
          attempt?: number
          feedback?: string | null
          file_name?: string
          file_size?: number
          graded_at?: string | null
          graded_by?: string | null
          id?: string
          mime_type?: string
          note?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["submission_status"]
          storage_path?: string
          student_id?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_graded_by_fkey"
            columns: ["graded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transcript_requests: {
        Row: {
          admin_note: string | null
          copies: number
          created_at: string
          id: string
          processed_by: string | null
          purpose: string
          status: Database["public"]["Enums"]["legalization_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          copies: number
          created_at?: string
          id?: string
          processed_by?: string | null
          purpose: string
          status?: Database["public"]["Enums"]["legalization_status"]
          student_id?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          copies?: number
          created_at?: string
          id?: string
          processed_by?: string | null
          purpose?: string
          status?: Database["public"]["Enums"]["legalization_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transcript_requests_processed_by_fkey"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transcript_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_student_cumulative_gpa: {
        Row: {
          credits_passed: number | null
          credits_taken: number | null
          ipk: number | null
          student_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_student_semester_gpa: {
        Row: {
          academic_year: string | null
          credits: number | null
          ips: number | null
          period_code: string | null
          period_id: string | null
          period_name: string | null
          semester: Database["public"]["Enums"]["semester_type"] | null
          student_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _close_attendance_session: {
        Args: { p_actor: string; p_session_id: string }
        Returns: undefined
      }
      _grade_quiz_attempt: {
        Args: { p_attempt_id: string }
        Returns: undefined
      }
      check_in_attendance: {
        Args: {
          p_method?: Database["public"]["Enums"]["attendance_method"]
          p_token: string
        }
        Returns: Json
      }
      class_member_names: {
        Args: { p_class_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      close_attendance_session: {
        Args: { p_session_id: string }
        Returns: undefined
      }
      close_expired_attendance_sessions: { Args: never; Returns: number }
      edom_class_summary: { Args: { p_class_id: string }; Returns: Json }
      edom_period_overview: {
        Args: { p_period_id: string }
        Returns: {
          average: number
          class_id: string
          class_name: string
          course_code: string
          course_name: string
          enrolled: number
          lecturer_name: string
          responses: number
        }[]
      }
      ensure_krs: {
        Args: never
        Returns: {
          created_at: string
          id: string
          max_credits: number
          period_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["krs_status"]
          student_id: string
          submitted_at: string | null
          total_credits: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "krs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      extend_attendance_session: {
        Args: { p_minutes?: number; p_session_id: string }
        Returns: {
          class_id: string
          closed_at: string | null
          created_at: string
          expires_at: string
          id: string
          meeting_number: number
          opened_at: string
          opened_by: string
          token: string
          topic: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      finalize_expired_quiz_attempts: {
        Args: { p_quiz_id: string }
        Returns: number
      }
      forum_link: {
        Args: { p_class_id: string; p_thread_id: string; p_user_id: string }
        Returns: string
      }
      generate_attendance_token: { Args: never; Returns: string }
      get_class_availability: {
        Args: { p_period_id: string }
        Returns: {
          capacity: number
          class_id: string
          enrolled: number
        }[]
      }
      get_max_credits: { Args: { p_student_id: string }; Returns: number }
      get_my_quiz_attempt: { Args: { p_quiz_id: string }; Returns: Json }
      get_my_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      grade_letter: {
        Args: { p_score: number }
        Returns: Record<string, unknown>
      }
      grade_quiz_essay: {
        Args: {
          p_attempt_id: string
          p_feedback?: string
          p_points: number
          p_question_id: string
        }
        Returns: undefined
      }
      has_quiz_attempt: { Args: { p_quiz_id: string }; Returns: boolean }
      health_check: { Args: never; Returns: Json }
      is_admin: { Args: never; Returns: boolean }
      is_advisor_of: { Args: { p_student_id: string }; Returns: boolean }
      is_class_lecturer: { Args: { p_class_id: string }; Returns: boolean }
      is_enrolled: { Args: { p_class_id: string }; Returns: boolean }
      is_lecturer_of_student: {
        Args: { p_student_id: string }
        Returns: boolean
      }
      is_quiz_lecturer: { Args: { p_quiz_id: string }; Returns: boolean }
      log_app_error: {
        Args: {
          p_digest?: string
          p_kind: string
          p_message: string
          p_method?: string
          p_path?: string
          p_secret: string
          p_stack?: string
          p_user_id?: string
        }
        Returns: undefined
      }
      my_attendance: {
        Args: { p_period_id: string }
        Returns: {
          checked_in_at: string
          class_id: string
          is_closed: boolean
          meeting_number: number
          opened_at: string
          status: Database["public"]["Enums"]["attendance_status"]
        }[]
      }
      my_open_attendance_sessions: {
        Args: never
        Returns: {
          already_checked_in: boolean
          class_id: string
          expires_at: string
          meeting_number: number
          session_id: string
          topic: string
        }[]
      }
      my_quiz_statuses: {
        Args: { p_class_ids?: string[] }
        Returns: {
          deadline_at: string
          quiz_id: string
          status: Database["public"]["Enums"]["attempt_status"]
          submitted_at: string
        }[]
      }
      my_sessions: {
        Args: never
        Returns: {
          aal: string
          created_at: string
          id: string
          ip: string
          is_current: boolean
          last_active_at: string
          user_agent: string
        }[]
      }
      notification_category: { Args: { p_type: string }; Returns: string }
      open_attendance_session: {
        Args: {
          p_class_id: string
          p_meeting: number
          p_minutes?: number
          p_topic?: string
        }
        Returns: {
          class_id: string
          closed_at: string | null
          created_at: string
          expires_at: string
          id: string
          meeting_number: number
          opened_at: string
          opened_by: string
          token: string
          topic: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      prune_push_subscription: {
        Args: { p_endpoint: string; p_secret: string }
        Returns: boolean
      }
      quiz_has_attempts: { Args: { p_quiz_id: string }; Returns: boolean }
      recompute_assignment_score: {
        Args: { p_class_id: string; p_student_id: string }
        Returns: undefined
      }
      recompute_attendance_score: {
        Args: { p_class_id: string; p_student_id: string }
        Returns: undefined
      }
      record_quiz_focus_lost: {
        Args: { p_attempt_id: string }
        Returns: undefined
      }
      regenerate_attendance_token: {
        Args: { p_session_id: string }
        Returns: {
          class_id: string
          closed_at: string | null
          created_at: string
          expires_at: string
          id: string
          meeting_number: number
          opened_at: string
          opened_by: string
          token: string
          topic: string | null
        }
        SetofOptions: {
          from: "*"
          to: "attendance_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      register_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      review_krs: {
        Args: { p_approve: boolean; p_krs_id: string; p_note?: string }
        Returns: {
          created_at: string
          id: string
          max_credits: number
          period_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["krs_status"]
          student_id: string
          submitted_at: string | null
          total_credits: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "krs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      revoke_my_session: { Args: { p_session_id: string }; Returns: boolean }
      save_quiz_answer: {
        Args: {
          p_attempt_id: string
          p_choice?: number
          p_essay?: string
          p_question_id: string
        }
        Returns: string
      }
      set_academic_rules: {
        Args: {
          p_credit_rows: Json
          p_default_max_credits: number
          p_edom_min_responses: number
          p_exam_min_attendance: number
        }
        Returns: undefined
      }
      set_active_period: { Args: { p_period_id: string }; Returns: undefined }
      set_edom_open: {
        Args: { p_open: boolean; p_period_id: string }
        Returns: undefined
      }
      set_grade_scale: { Args: { p_rows: Json }; Returns: number }
      start_quiz_attempt: { Args: { p_quiz_id: string }; Returns: string }
      submit_edom: {
        Args: { p_class_id: string; p_comment?: string; p_scores: Json }
        Returns: string
      }
      submit_krs: {
        Args: { p_krs_id: string }
        Returns: {
          created_at: string
          id: string
          max_credits: number
          period_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["krs_status"]
          student_id: string
          submitted_at: string | null
          total_credits: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "krs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_quiz_attempt: {
        Args: { p_attempt_id: string }
        Returns: undefined
      }
      thread_class: { Args: { p_thread_id: string }; Returns: string }
      validate_krs: { Args: { p_krs_id: string }; Returns: string[] }
    }
    Enums: {
      attempt_status: "in_progress" | "submitted"
      attendance_method: "token" | "qr" | "manual" | "auto"
      attendance_status: "hadir" | "izin" | "sakit" | "alpha"
      calendar_category: "akademik" | "ujian" | "libur"
      day_of_week: "senin" | "selasa" | "rabu" | "kamis" | "jumat" | "sabtu"
      enrollment_status: "active" | "dropped" | "completed"
      krs_status: "draft" | "submitted" | "approved" | "rejected"
      legalization_status:
        | "diajukan"
        | "diproses"
        | "siap"
        | "selesai"
        | "ditolak"
      material_type: "pdf" | "ppt" | "doc" | "video" | "link" | "other"
      question_kind: "mcq" | "true_false" | "essay"
      quiz_kind: "kuis" | "uts" | "uas"
      semester_type: "ganjil" | "genap" | "pendek"
      submission_status: "submitted" | "late" | "graded"
      user_role: "mahasiswa" | "dosen" | "admin"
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
      attempt_status: ["in_progress", "submitted"],
      attendance_method: ["token", "qr", "manual", "auto"],
      attendance_status: ["hadir", "izin", "sakit", "alpha"],
      calendar_category: ["akademik", "ujian", "libur"],
      day_of_week: ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"],
      enrollment_status: ["active", "dropped", "completed"],
      krs_status: ["draft", "submitted", "approved", "rejected"],
      legalization_status: [
        "diajukan",
        "diproses",
        "siap",
        "selesai",
        "ditolak",
      ],
      material_type: ["pdf", "ppt", "doc", "video", "link", "other"],
      question_kind: ["mcq", "true_false", "essay"],
      quiz_kind: ["kuis", "uts", "uas"],
      semester_type: ["ganjil", "genap", "pendek"],
      submission_status: ["submitted", "late", "graded"],
      user_role: ["mahasiswa", "dosen", "admin"],
    },
  },
} as const

