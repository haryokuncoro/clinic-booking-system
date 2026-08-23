"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { logger } from "@/lib/logger";

export async function signIn(email: string, password: string) {
  try {
    await auth.api.signInEmail({ body: { email, password } });
    return { success: true, message: "Sign-in successful" };
  } catch (error) {
    logger.error({ error }, "Sign-in failed:");
    return { success: false, message: "Sign-in failed" };
  }
}

export async function signUp(name: string, email: string, password: string) {
  try {
    await auth.api.signUpEmail({ body: { email, password, name } });
    return { success: true, message: "Sign-up successful" };
  } catch (error) {
    logger.error({ error }, "Sign-up failed:");
    return { success: false, message: "Sign-up failed" };
  }
}

export async function updateProfile(
  name: string,
  email: string,
  password?: string,
  currentPassword?: string,
) {
  try {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({ headers: requestHeaders });

    if (!session) {
      return {
        success: false,
        message: "You must be signed in to update your profile",
      };
    }

    await auth.api.updateUser({
      body: { name },
      headers: requestHeaders,
    });

    if (password && currentPassword) {
      await auth.api.changePassword({
        body: { currentPassword, newPassword: password },
        headers: requestHeaders,
      });
      
    }

    if (email !== session.user.email) {
      await auth.api.changeEmail({
        body: { newEmail: email },
        headers: requestHeaders,
      });
    }

    return { success: true, message: "Profile updated successfully" };
  } catch (error) {
    logger.error({ error }, "Profile update failed:");
    return { success: false, message: `Profile update failed. ${error}` };
  }
}

export async function signOut() {
  try {
    await auth.api.signOut({
      headers: await headers(),
    });
    return { success: true, message: "Sign-out successful" };
  } catch (error) {
    logger.error({ error }, "Sign-out failed:");
    return { success: false, message: "Sign-out failed" };
  }
}
