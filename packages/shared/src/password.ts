// The rules live in the Edge Function contract that enforces them.
export {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  passwordProblem,
} from "../../../supabase/functions/_shared/admin-users-contract";
