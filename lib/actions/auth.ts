"use server"

import {auth} from "@/lib/auth";
import {headers} from "next/headers";

export async function signIn(email: string, password: string) {
  try {
    await auth.api.signInEmail({ body: { email, password } });
    return { success: true, message: "Sign-in successful" };
  } catch (error) {
    console.error("Sign-in failed:", error);
    return { success: false, message: "Sign-in failed" };
  }
}

export async function signUp(name: string, email: string, password: string) {
  try {
    await auth.api.signUpEmail({ body: { email, password, name } });
    return { success: true, message: "Sign-up successful" };
  } catch (error) {
    console.error("Sign-up failed:", error);
    return { success: false, message: "Sign-up failed" };
  }
}

export async function signOut() {
  try {
    await auth.api.signOut({
      headers: await headers(),
    });
    return { success: true, message: "Sign-out successful" };
  } catch (error) {
    console.error("Sign-out failed:", error);
    return { success: false, message: "Sign-out failed" };
  }
}