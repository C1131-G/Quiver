import { router } from "expo-router";

import { ChangePasswordForm } from "@/auth/change-password-form";

const ChangePasswordRoute = () => (
  <ChangePasswordForm onDone={() => router.back()} />
);

export default ChangePasswordRoute;
