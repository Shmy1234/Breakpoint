import React from "react";
import { AuthForm } from "@/components/ui/AuthForm";
import { getAuthProvidersAvailability } from "@/server/auth";

export default function SignInPage() {
  return <AuthForm mode="sign-in" providers={getAuthProvidersAvailability()} />;
}
