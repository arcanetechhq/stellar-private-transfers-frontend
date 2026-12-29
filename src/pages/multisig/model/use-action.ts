import { useCallback, useEffect, useRef, useState } from "react";
import type { SharedAccountsService } from "@arcanetech/privacy-sdk-stellar";
import { reportFailure } from "@/shared/lib/failure";
import {
  runOnSharedAccounts,
  sharedAccountErrorKey,
  sharedAccountWarnings,
} from "@/features/shared-accounts";

type ActionState = {
  busy: boolean;
  errorKey?: string;
  warnings: readonly string[];
};

const IDLE: ActionState = { busy: false, warnings: [] };

export type AccountAction = ActionState & {
  run: <Result>(
    work: (service: SharedAccountsService) => Promise<Result>,
  ) => Promise<Result | undefined>;
  reset: () => void;
};

export function useAction(): AccountAction {
  const [state, setState] = useState(IDLE);
  const isRunning = useRef(false);
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const show = useCallback((next: ActionState) => {
    if (isMounted.current) {
      setState(next);
    }
  }, []);

  const run = useCallback<AccountAction["run"]>(
    async (work) => {
      if (isRunning.current) {
        return;
      }
      isRunning.current = true;
      show({ busy: true, warnings: [] });
      try {
        const result = await runOnSharedAccounts(work);
        show(IDLE);
        return result;
      } catch (error) {
        reportFailure("multisig", error);
        show({
          busy: false,
          errorKey: sharedAccountErrorKey(error),
          warnings: sharedAccountWarnings(error),
        });
      } finally {
        isRunning.current = false;
      }
    },
    [show],
  );
  const reset = useCallback(() => {
    show(IDLE);
  }, [show]);
  return { ...state, run, reset };
}
