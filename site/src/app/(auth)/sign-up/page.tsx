import React from "react";
import { AuthForm } from "@/components/ui/AuthForm";
import { getAuthProvidersAvailability } from "@/server/auth";

export default function SignUpPage() {
  return <AuthForm mode="sign-up" providers={getAuthProvidersAvailability()} />;
}
