"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/supabase/auth";

const inquiryUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "contacted", "closed"]),
});

export async function updateInquiryStatus(
  formData: FormData,
): Promise<{ error?: string; success?: boolean }> {
  const { supabase } = await requireAdmin();
  const parsed = inquiryUpdateSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? ""),
  });
  if (!parsed.success) return { error: "This inquiry update is not valid." };

  const { error } = await supabase
    .from("inquiries")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);
  if (error) return { error: "The inquiry status could not be updated. Please try again." };

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  return { success: true };
}
