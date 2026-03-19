/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Submit Command
 *
 * Triggers full form validation and executes a success callback if valid.
 */

import type { CommandContext } from "../../types/commands";

export const submit = async (
  context: CommandContext,
  payload: { onSuccess: (data: any) => void; onError?: (errors: any) => void },
): Promise<void> => {
  // 1. Run full validation
  await context.executeCommand("validateAll");

  // 2. Check for errors
  const hasErrors = Object.keys(context.errors).some(
    (key) => context.errors[key] && context.errors[key].length > 0,
  );

  if (hasErrors) {
    if (payload.onError) {
      payload.onError(context.errors);
    }
  } else {
    // 3. Trigger success callback
    payload.onSuccess(context.data);
  }
};
