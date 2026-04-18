export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type AllowanceType = 'meal' | 'overnight' | 'transport' | 'handphone' | 'custom'
export type AllowanceStatus = 'approved' | 'rejected'
export type LeaveStatus = 'pending' | 'approved' | 'rejected'
export type PayrollStatus = 'draft' | 'finalized'

type NoRel = { Relationships: [] }

export interface Database {
  public: {
    Tables: {
      drivers: {
        Row: {
          id: string
          name: string
          phone_number: string
          email: string
          monthly_salary: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          phone_number: string
          email: string
          monthly_salary: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          name?: string
          phone_number?: string
          email?: string
          monthly_salary?: number
          is_active?: boolean
        }
        Relationships: []
      }
      attendance: {
        Row: {
          id: string
          driver_id: string
          date: string
          clock_in_at: string
          clock_out_at: string | null
          clock_in_lat: number
          clock_in_lng: number
          clock_out_lat: number | null
          clock_out_lng: number | null
          is_public_holiday: boolean
          hours_worked: number | null
          ot_hours: number | null
        }
        Insert: {
          id?: string
          driver_id: string
          date: string
          clock_in_at: string
          clock_out_at?: string | null
          clock_in_lat: number
          clock_in_lng: number
          clock_out_lat?: number | null
          clock_out_lng?: number | null
          is_public_holiday?: boolean
        }
        Update: {
          clock_out_at?: string | null
          clock_out_lat?: number | null
          clock_out_lng?: number | null
          is_public_holiday?: boolean
        }
        Relationships: []
      }
      allowances: {
        Row: {
          id: string
          driver_id: string
          date: string
          type: AllowanceType
          description: string | null
          amount: number
          receipt_url: string | null
          status: AllowanceStatus
          rejection_reason: string | null
          submitted_at: string
          reviewed_at: string | null
          reviewed_by: string | null
        }
        Insert: {
          id?: string
          driver_id: string
          date: string
          type: AllowanceType
          description?: string | null
          amount: number
          receipt_url?: string | null
          status?: AllowanceStatus
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          status?: AllowanceStatus
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: []
      }
      leave_requests: {
        Row: {
          id: string
          driver_id: string
          date: string
          type: string
          reason: string | null
          status: LeaveStatus
          created_at: string
        }
        Insert: {
          id?: string
          driver_id: string
          date: string
          type?: string
          reason?: string | null
          status?: LeaveStatus
          created_at?: string
        }
        Update: {
          status?: LeaveStatus
          reason?: string | null
        }
        Relationships: []
      }
      public_holidays: {
        Row: {
          id: string
          date: string
          name: string
        }
        Insert: {
          id?: string
          date: string
          name: string
        }
        Update: {
          date?: string
          name?: string
        }
        Relationships: []
      }
      payroll_runs: {
        Row: {
          id: string
          driver_id: string
          month: number
          year: number
          base_salary: number
          working_days: number
          unpaid_leave_days: number
          leave_deduction: number
          ot_hours: number
          ot_amount: number
          allowances_total: number
          gross_pay: number
          status: PayrollStatus
          generated_at: string
          finalized_at: string | null
        }
        Insert: {
          id?: string
          driver_id: string
          month: number
          year: number
          base_salary: number
          working_days: number
          unpaid_leave_days?: number
          leave_deduction?: number
          ot_hours?: number
          ot_amount?: number
          allowances_total?: number
          gross_pay: number
          status?: PayrollStatus
          generated_at?: string
          finalized_at?: string | null
        }
        Update: {
          status?: PayrollStatus
          finalized_at?: string | null
        }
        Relationships: []
      }
      admins: {
        Row: {
          id: string
          email: string
          name: string
        }
        Insert: {
          id: string
          email: string
          name: string
        }
        Update: {
          email?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
