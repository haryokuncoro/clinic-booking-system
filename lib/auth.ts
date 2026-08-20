import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import * as schema from "@/db/schema";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db"; 
import { admin } from "better-auth/plugins";

export const auth = betterAuth({
    emailAndPassword:{
        enabled: true,
    },
    database: drizzleAdapter(db, {
        provider: "pg", 
        schema,
    }),
    plugins: [nextCookies(), admin()],
});