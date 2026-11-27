"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/supabase/auth";
import { createAdminSupabaseClient, isAdminManagementConfigured } from "@/lib/supabase/admin";

export type AdminFormState = {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string>;
};

export type AdminActionResult = { error?: string };

const createAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(12, "Use at least 12 characters.").max(128),
  confirm_password: z.string().min(1, "Confirm the password.").max(128),
});

export async function createAdmin(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const { user } = await requireSuperAdmin();
  const parsed = createAdminSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  if (parsed.data.password !== parsed.data.confirm_password) {
    return {
      status: "error",
      message: "The passwords do not match.",
      fieldErrors: { confirm_password: "Enter the same password again." },
    };
  }

  if (!isAdminManagementConfigured()) {
    return {
      status: "error",
      message: "Add Admins is not configured yet. Add the server-only SUPABASE_SECRET_KEY and restart the website.",
    };
  }

  const adminClient = createAdminSupabaseClient();
  const { data: existingAdmin } = await adminClient
    .from("admin_users")
    .select("user_id")
    .eq("email", parsed.data.email)
    .maybeSingle();

  if (existingAdmin) {
    return {
      status: "error",
      message: "That email already has administrator access.",
      fieldErrors: { email: "Use a different email address." },
    };
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
  });

  if (createError || !created.user) {
    return { status: "error", message: "The administrator account could not be created. The email may already be registered." };
  }

  const { error: grantError } = await adminClient.from("admin_users").insert({
    user_id: created.user.id,
    email: parsed.data.email,
    role: "admin",
    created_by: user.id,
  });

  if (grantError) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    return { status: "error", message: "The account was created, but administrator access could not be granted. Please try again." };
  }

  revalidatePath("/admin/admins");
  return { status: "success", message: `${parsed.data.email} can now sign in as an administrator.` };
}

export async function deleteAdmin(userId: string): Promise<AdminActionResult> {
  const { supabase, user } = await requireSuperAdmin();
  const parsedId = z.uuid().safeParse(userId.trim());

  if (!parsedId.success) return { error: "Invalid administrator account." };
  if (parsedId.data === user.id) return { error: "You cannot delete your own super-admin account." };

  const { data: target, error: targetError } = await supabase
    .from("admin_users")
    .select("user_id, role")
    .eq("user_id", parsedId.data)
    .maybeSingle();

  if (targetError || !target) return { error: "Administrator account not found." };
  if (target.role === "super_admin") return { error: "Super-admin accounts are protected and cannot be deleted." };
  if (!isAdminManagementConfigured()) return { error: "Add Admins is not configured yet." };

  const adminClient = createAdminSupabaseClient();
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(parsedId.data);
  if (deleteError) return { error: "The administrator account could not be deleted. Please try again." };

  revalidatePath("/admin/admins");
  return {};
}
