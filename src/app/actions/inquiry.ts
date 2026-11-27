"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type InquiryFormState = {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string>;
};

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  phone: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().min(10, "Please add a little more detail.").max(3000),
  property_id: z.string().uuid().nullable().optional(),
  website: z.string().max(0).optional().default(""),
});

export async function submitInquiry(
  _previousState: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  const rawPropertyId = String(formData.get("property_id") ?? "").trim();
  const parsed = inquirySchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    message: formData.get("message"),
    property_id: rawPropertyId || null,
    website: formData.get("website"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  if (parsed.data.website) {
    return { status: "success", message: "Thank you. Your message has been received." };
  }

  if (!isSupabaseConfigured()) {
    return {
      status: "error",
      message: "Our inquiry service is being set up. Please contact us directly for now.",
    };
  }

  let supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return {
      status: "error",
      message: "We couldn’t send your message right now. Please try again shortly.",
    };
  }

  const { error } = await supabase.from("inquiries").insert({
    property_id: parsed.data.property_id,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    message: parsed.data.message,
    status: "new",
    website: "",
  });

  if (error) {
    return {
      status: "error",
      message: "We couldn’t send your message right now. Please try again shortly.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  return {
    status: "success",
    message: "Thank you. Your message has been received, and our team will be in touch soon.",
  };
}
