import 'server-only'

import { redirect } from 'next/navigation'
import type { AdminRole } from '@/lib/types'
import { createServerSupabaseClient } from './server'

/**
 * Authorizes protected admin routes and Server Actions.
 * Do not call this helper from the login page.
 */
export async function requireAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    redirect('/admin/login?error=setup')
  }

  const supabase = await createServerSupabaseClient()
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError || !authData.user) {
    redirect('/admin/login')
  }

  const user = authData.user
  const { data: adminGrant, error: adminError } = await supabase
    .from('admin_users')
    .select('user_id, role')
    .eq('user_id', user.id)
    .maybeSingle()

  if (adminError || !adminGrant) {
    redirect('/admin/login?error=unauthorized')
  }

  return { supabase, user, role: adminGrant.role as AdminRole }
}

export async function requireSuperAdmin() {
  const context = await requireAdmin()
  if (context.role !== 'super_admin') redirect('/admin')
  return context
}
