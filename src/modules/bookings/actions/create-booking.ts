"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { bookTable, type BookTableInput, type BookTableResult } from "../application/book-table";

export type { BookTableInput as CreateBookingInput, BookTableResult as CreateBookingResult };

/**
 * Server Action para crear reservas desde el panel staff.
 * Agrega autenticación y revalidación de caché encima de `bookTable`.
 */
export async function createBooking(input: BookTableInput): Promise<BookTableResult> {
  if (!(await hasValidStaffSession())) {
    redirect("/login-staff");
  }

  const result = await bookTable(prisma, input);

  if (result.ok) {
    revalidatePath("/staff");
  }

  return result;
}
