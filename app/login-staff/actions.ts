"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getExpectedStaffSessionToken,
  isStaffPasswordValid,
  STAFF_SESSION_COOKIE,
} from "@/lib/staff-auth";

export async function loginStaff(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  if (!isStaffPasswordValid(password)) {
    redirect("/login-staff?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set(STAFF_SESSION_COOKIE, getExpectedStaffSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect("/staff");
}
